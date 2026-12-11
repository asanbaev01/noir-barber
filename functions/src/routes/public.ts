import { Router } from 'express';
import type { Firestore } from 'firebase-admin/firestore';
import { z } from 'zod';
import type { BarberRef, CategoryDTO, ReviewSummaryDTO } from '@noir/shared';
import { ApiError } from '../errors';
import { db } from '../firebase';
import { pageQuery, paginate } from '../pagination';
import { COLLECTIONS, toBarber, toBarberRef, toCategory, toGalleryItem, toReview, toService } from '../store';
import { availability, loadSettings } from '../slots';
import { isDay } from '../time';

/**
 * Public read API, exactly as in docs/API-CONTRACT.md. Only active / published / approved records are returned.
 * Filters take slugs (as the site's URLs do) and are resolved to ids on the server.
 */
const slugParam = z
  .string()
  .regex(/^[a-z0-9-]{1,80}$/)
  .optional();
const boolParam = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === 'true'));

async function activeCategories(store: Firestore): Promise<Map<string, CategoryDTO>> {
  const snap = await store.collection(COLLECTIONS.categories).where('isActive', '==', true).get();
  return new Map(snap.docs.map((d) => [d.id, toCategory(d)]));
}

async function barberIdBySlug(store: Firestore, slug: string): Promise<string | null> {
  const snap = await store.collection(COLLECTIONS.barbers).where('slug', '==', slug).where('isActive', '==', true).limit(1).get();
  return snap.docs[0]?.id ?? null;
}

export function publicRouter(): Router {
  const r = Router();

  r.get('/categories', async (_req, res) => {
    const snap = await db().collection(COLLECTIONS.categories).where('isActive', '==', true).orderBy('order').get();
    res.json(snap.docs.map(toCategory));
  });

  r.get('/services', async (req, res) => {
    const q = pageQuery(20, 100).extend({ category: slugParam, featured: boolParam }).parse(req.query);
    const store = db();
    const categories = await activeCategories(store);
    let query = store.collection(COLLECTIONS.services).where('isActive', '==', true);
    if (q.category) {
      const category = [...categories.values()].find((c) => c.slug === q.category);
      if (!category) {
        res.json({ data: [], meta: { page: q.page, limit: q.limit, total: 0, pages: 0 } });
        return;
      }
      query = query.where('categoryId', '==', category.id);
    }
    if (q.featured !== undefined) query = query.where('isFeatured', '==', q.featured);
    res.json(await paginate(query.orderBy('order'), q, (d) => toService(d, categories)));
  });

  r.get('/barbers', async (req, res) => {
    const q = pageQuery(20, 50).parse(req.query);
    const query = db().collection(COLLECTIONS.barbers).where('isActive', '==', true).orderBy('order');
    res.json(await paginate(query, q, toBarber));
  });

  r.get('/barbers/:slug', async (req, res) => {
    const slug = z
      .string()
      .regex(/^[a-z0-9-]{1,80}$/)
      .safeParse(req.params.slug);
    if (!slug.success) throw new ApiError(404, 'NOT_FOUND', 'Barber not found');
    const snap = await db()
      .collection(COLLECTIONS.barbers)
      .where('slug', '==', slug.data)
      .where('isActive', '==', true)
      .limit(1)
      .get();
    const doc = snap.docs[0];
    if (!doc) throw new ApiError(404, 'NOT_FOUND', 'Barber not found');
    res.json(toBarber(doc));
  });

  r.get('/gallery', async (req, res) => {
    const q = pageQuery(24, 60).extend({ barber: slugParam }).parse(req.query);
    const store = db();
    let query = store.collection(COLLECTIONS.gallery).where('isPublished', '==', true);
    if (q.barber) {
      const id = await barberIdBySlug(store, q.barber);
      if (!id) {
        res.json({ data: [], meta: { page: q.page, limit: q.limit, total: 0, pages: 0 } });
        return;
      }
      query = query.where('barberId', '==', id);
    }
    const barbersSnap = await store.collection(COLLECTIONS.barbers).where('isActive', '==', true).get();
    const barbers = new Map<string, BarberRef>(barbersSnap.docs.map((d) => [d.id, toBarberRef(d)]));
    res.json(await paginate(query.orderBy('order'), q, (d) => toGalleryItem(d, barbers)));
  });

  r.get('/reviews', async (req, res) => {
    const q = pageQuery(12, 50).extend({ barber: slugParam }).parse(req.query);
    const store = db();
    let query = store.collection(COLLECTIONS.reviews).where('status', '==', 'approved');
    if (q.barber) {
      const id = await barberIdBySlug(store, q.barber);
      if (!id) {
        res.json({ data: [], meta: { page: q.page, limit: q.limit, total: 0, pages: 0 } });
        return;
      }
      query = query.where('barberId', '==', id);
    }
    res.json(await paginate(query.orderBy('createdAt', 'desc'), q, toReview));
  });

  r.get('/reviews/summary', async (req, res) => {
    const q = z.object({ barber: slugParam }).parse(req.query);
    const store = db();
    let query = store.collection(COLLECTIONS.reviews).where('status', '==', 'approved');
    if (q.barber) {
      const id = await barberIdBySlug(store, q.barber);
      const empty: ReviewSummaryDTO = { average: null, count: 0, distribution: [0, 0, 0, 0, 0] };
      if (!id) {
        res.json(empty);
        return;
      }
      query = query.where('barberId', '==', id);
    }
    // Computed on the server with aggregation queries; never derived in the browser.
    const counts = await Promise.all([1, 2, 3, 4, 5].map((star) => query.where('rating', '==', star).count().get()));
    const distribution = counts.map((c) => c.data().count) as ReviewSummaryDTO['distribution'];
    const count = distribution.reduce((a, b) => a + b, 0);
    const average = count ? Math.round((distribution.reduce((sum, n, i) => sum + n * (i + 1), 0) / count) * 10) / 10 : null;
    res.json({ average, count, distribution } satisfies ReviewSummaryDTO);
  });

  r.get('/settings/public', async (_req, res) => {
    res.set('Cache-Control', 'public, max-age=60');
    res.json(await loadSettings(db()));
  });

  r.get('/appointments/available-slots', async (req, res) => {
    const q = z
      .object({
        barberId: z.string().min(1).max(128),
        serviceId: z.string().min(1).max(128),
        date: z.string().refine(isDay, 'Expected YYYY-MM-DD'),
      })
      .parse(req.query);
    res.set('Cache-Control', 'no-store');
    res.json((await availability(db(), q)).dto);
  });

  return r;
}
