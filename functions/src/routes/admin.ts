import { Router, type Response } from 'express';
import { FieldValue, type Transaction } from 'firebase-admin/firestore';
import { z, type ZodType } from 'zod';
import { DEFAULT_CURRENCY } from '@noir/shared';
import {
  barberInputSchema,
  categoryInputSchema,
  galleryInputSchema,
  serviceInputSchema,
  settingsInputSchema,
  type MediaInput,
} from '@noir/shared/schemas';
import { authenticate, currentUser, requireRole, type RequestUser } from '../auth';
import { ApiError } from '../errors';
import { bucket, db } from '../firebase';
import { pageQuery, paginate } from '../pagination';
import { COLLECTIONS, SETTINGS_PUBLIC_DOC, toAdmin } from '../store';
import { adminOpsRouter } from './adminOps';

/**
 * Admin CRUD (Phase 4). Every route requires a verified ID token whose custom claim role is "admin".
 * Server-owned fields (ids, rating, ratingCount, userId, currency, timestamps) are never taken from the body.
 * Every write is recorded in auditLog in the same transaction.
 */
const idParam = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

function audit(tx: Transaction, actor: RequestUser, action: string, collection: string, id: string) {
  tx.create(db().collection(COLLECTIONS.auditLog).doc(), {
    action,
    collection,
    docId: id,
    uid: actor.uid,
    at: FieldValue.serverTimestamp(),
  });
}

async function assertMediaExists(media: MediaInput | null | undefined) {
  if (media?.provider !== 'firebase') return;
  const [exists] = await bucket().file(media.path).exists();
  if (!exists)
    throw new ApiError(400, 'MEDIA_NOT_FOUND', `No uploaded file at ${media.path}`, [
      { path: 'path', message: 'File not found' },
    ]);
}

async function assertExists(collection: string, ids: string[], field: string) {
  if (ids.length === 0) return;
  const refs = ids.map((id) => db().collection(collection).doc(id));
  const docs = await db().getAll(...refs);
  const missing = docs.filter((d) => !d.exists).map((d) => d.id);
  if (missing.length)
    throw new ApiError(400, 'REFERENCE_NOT_FOUND', `Unknown ${field}: ${missing.join(', ')}`, [
      { path: field, message: 'Not found' },
    ]);
}

async function firstUse(checks: Array<() => Promise<boolean>>, what: string) {
  for (const check of checks)
    if (await check()) throw new ApiError(409, 'IN_USE', `This ${what} is still referenced and cannot be deleted`);
}

const used = (collection: string, field: string, op: '==' | 'array-contains', id: string) => async () =>
  !(await db().collection(collection).where(field, op, id).limit(1).get()).empty;

interface Resource<T extends Record<string, unknown>> {
  collection: string;
  schema: ZodType<T>;
  slugged: boolean;
  /** Reference and media checks before a write. */
  validate?: (input: T) => Promise<void>;
  /** Server-owned fields added on create. */
  onCreate?: (input: T) => Promise<Record<string, unknown>>;
  /** Extra fields recomputed on every write. */
  derived?: (input: T) => Promise<Record<string, unknown>>;
  /** Delete guards: each returns true when the record is still referenced. */
  inUse?: (id: string) => Array<() => Promise<boolean>>;
  label: string;
}

async function businessCurrency(): Promise<string> {
  const doc = await db().doc(SETTINGS_PUBLIC_DOC).get();
  return (doc.get('currency') as string | undefined) ?? DEFAULT_CURRENCY;
}

const resources = [
  {
    collection: COLLECTIONS.categories,
    schema: categoryInputSchema,
    slugged: true,
    label: 'category',
    inUse: (id: string) => [used(COLLECTIONS.services, 'categoryId', '==', id)],
  } satisfies Resource<z.infer<typeof categoryInputSchema>>,
  {
    collection: COLLECTIONS.services,
    schema: serviceInputSchema,
    slugged: true,
    label: 'service',
    validate: async (input: z.infer<typeof serviceInputSchema>) => {
      await assertExists(COLLECTIONS.categories, [input.categoryId], 'categoryId');
      await assertMediaExists(input.image);
    },
    derived: async () => ({ currency: await businessCurrency() }),
    inUse: (id: string) => [
      used(COLLECTIONS.barbers, 'serviceIds', 'array-contains', id),
      used(COLLECTIONS.appointments, 'serviceId', '==', id),
    ],
  } satisfies Resource<z.infer<typeof serviceInputSchema>>,
  {
    collection: COLLECTIONS.barbers,
    schema: barberInputSchema,
    slugged: true,
    label: 'barber',
    validate: async (input: z.infer<typeof barberInputSchema>) => {
      await assertExists(COLLECTIONS.services, [...new Set(input.serviceIds)], 'serviceIds');
      await assertMediaExists(input.photo);
    },
    onCreate: async () => ({ rating: null, ratingCount: 0, userId: null }),
    inUse: (id: string) => [
      used(COLLECTIONS.appointments, 'barberId', '==', id),
      used(COLLECTIONS.reviews, 'barberId', '==', id),
      used(COLLECTIONS.gallery, 'barberId', '==', id),
    ],
  } satisfies Resource<z.infer<typeof barberInputSchema>>,
  {
    collection: COLLECTIONS.gallery,
    schema: galleryInputSchema,
    slugged: false,
    label: 'gallery item',
    validate: async (input: z.infer<typeof galleryInputSchema>) => {
      if (input.barberId) await assertExists(COLLECTIONS.barbers, [input.barberId], 'barberId');
      await assertMediaExists(input.image);
    },
  } satisfies Resource<z.infer<typeof galleryInputSchema>>,
] as Resource<Record<string, unknown>>[];

const slugRef = (collection: string, slug: string) => db().doc(`${COLLECTIONS.slugs}/${collection}_${slug}`);

function mountResource(r: Router, res: Resource<Record<string, unknown>>) {
  const base = `/${res.collection}`;

  r.get(base, async (req, out) => {
    const q = pageQuery(50, 200).parse(req.query);
    out.json(await paginate(db().collection(res.collection).orderBy('order'), q, toAdmin));
  });

  r.get(`${base}/:id`, async (req, out) => {
    const id = idParam.parse(req.params.id);
    const doc = await db().collection(res.collection).doc(id).get();
    if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', `No ${res.label} ${id}`);
    out.json(toAdmin(doc));
  });

  r.post(base, async (req, out) => {
    const actor = currentUser(out);
    const input = res.schema.parse(req.body);
    await res.validate?.(input);
    const extra = { ...(await res.onCreate?.(input)), ...(await res.derived?.(input)) };
    const store = db();
    const ref = store.collection(res.collection).doc();
    await store.runTransaction(async (tx) => {
      if (res.slugged) {
        const slug = input.slug as string;
        if ((await tx.get(slugRef(res.collection, slug))).exists)
          throw new ApiError(409, 'SLUG_TAKEN', `Slug "${slug}" is already used`);
        tx.create(slugRef(res.collection, slug), { collection: res.collection, refId: ref.id });
      }
      tx.create(ref, { ...input, ...extra, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      audit(tx, actor, 'create', res.collection, ref.id);
    });
    out.status(201).json(toAdmin(await ref.get()));
  });

  /** Full replacement of the editable fields; server-owned fields are kept. */
  r.put(`${base}/:id`, async (req, out) => {
    const actor = currentUser(out);
    const id = idParam.parse(req.params.id);
    const input = res.schema.parse(req.body);
    await res.validate?.(input);
    const extra = (await res.derived?.(input)) ?? {};
    const store = db();
    const ref = store.collection(res.collection).doc(id);
    await store.runTransaction(async (tx) => {
      const current = await tx.get(ref);
      if (!current.exists) throw new ApiError(404, 'NOT_FOUND', `No ${res.label} ${id}`);
      if (res.slugged) {
        const before = current.get('slug') as string;
        const after = input.slug as string;
        if (before !== after) {
          if ((await tx.get(slugRef(res.collection, after))).exists)
            throw new ApiError(409, 'SLUG_TAKEN', `Slug "${after}" is already used`);
          tx.delete(slugRef(res.collection, before));
          tx.create(slugRef(res.collection, after), { collection: res.collection, refId: id });
        }
      }
      tx.update(ref, { ...input, ...extra, updatedAt: FieldValue.serverTimestamp() });
      audit(tx, actor, 'update', res.collection, id);
    });
    out.json(toAdmin(await ref.get()));
  });

  r.delete(`${base}/:id`, async (req, out: Response) => {
    const actor = currentUser(out);
    const id = idParam.parse(req.params.id);
    const store = db();
    const ref = store.collection(res.collection).doc(id);
    if (!(await ref.get()).exists) throw new ApiError(404, 'NOT_FOUND', `No ${res.label} ${id}`);
    await firstUse(res.inUse?.(id) ?? [], res.label);
    await store.runTransaction(async (tx) => {
      const current = await tx.get(ref);
      if (!current.exists) throw new ApiError(404, 'NOT_FOUND', `No ${res.label} ${id}`);
      if (res.slugged) tx.delete(slugRef(res.collection, current.get('slug') as string));
      tx.delete(ref);
      audit(tx, actor, 'delete', res.collection, id);
    });
    out.status(204).end();
  });
}

export function adminRouter(): Router {
  const r = Router();
  r.use(authenticate, requireRole('admin'));

  // Operations first, so /admin/barbers/:id/... is not shadowed by the CRUD /:id routes.
  r.use(adminOpsRouter());
  for (const resource of resources) mountResource(r, resource);

  r.get('/settings', async (_req, res) => {
    const doc = await db().doc(SETTINGS_PUBLIC_DOC).get();
    if (!doc.exists) throw new ApiError(404, 'SETTINGS_NOT_CONFIGURED', 'Business settings have not been configured yet');
    res.json(toAdmin(doc));
  });

  r.put('/settings', async (req, res) => {
    const actor = currentUser(res);
    const input = settingsInputSchema.parse(req.body);
    const store = db();
    const ref = store.doc(SETTINGS_PUBLIC_DOC);
    await store.runTransaction(async (tx) => {
      tx.set(ref, {
        ...input,
        workingHours: [...input.workingHours].sort((a, b) => a.dayOfWeek - b.dayOfWeek),
        updatedAt: FieldValue.serverTimestamp(),
      });
      audit(tx, actor, 'update', COLLECTIONS.settings, 'public');
    });
    res.json(toAdmin(await ref.get()));
  });

  return r;
}
