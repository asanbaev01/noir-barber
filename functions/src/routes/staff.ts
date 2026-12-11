import { Router, type Response } from 'express';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import type { BarberStatsDTO, BlockedTimeDTO, WorkingDayDTO, WorkingHoursDTO } from '@noir/shared';
import { blockedTimeInputSchema, dateRangeQuery, statusChangeSchema, workingHoursInputSchema } from '@noir/shared/schemas';
import { changeStatus, toAppointment, type AppointmentDoc } from '../appointments';
import { authenticate, currentUser, requireRole, type RequestUser } from '../auth';
import { ApiError } from '../errors';
import { db } from '../firebase';
import { loadSettings } from '../slots';
import { COLLECTIONS, type BarberDoc, type WorkingHoursDoc } from '../store';
import { addDays, zonedToUtc } from '../time';

/**
 * Schedule tools shared by the barber dashboard (/barber, own chair only, Phase 8) and the admin
 * (/admin/barbers/:barberId/..., any chair, Phase 9). Barbers see a limited customer card (name, phone).
 */
const idParam = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

export async function readWorkingHours(barberId: string): Promise<WorkingHoursDTO> {
  const store = db();
  const settings = await loadSettings(store);
  const snap = await store.collection(COLLECTIONS.barbers).doc(barberId).collection(COLLECTIONS.workingHours).get();
  const stored = new Map(snap.docs.map((d) => [Number(d.id), d.data() as WorkingHoursDoc]));
  const days: WorkingDayDTO[] = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
    const s = stored.get(dayOfWeek);
    const fallback = settings.workingHours.find((d) => d.dayOfWeek === dayOfWeek);
    return s
      ? { dayOfWeek, isOpen: s.isOpen, open: s.open, close: s.close }
      : { dayOfWeek, isOpen: fallback?.isOpen ?? false, open: fallback?.open ?? null, close: fallback?.close ?? null };
  });
  return { barberId, days };
}

export async function writeWorkingHours(actor: RequestUser, barberId: string, body: unknown): Promise<WorkingHoursDTO> {
  const input = workingHoursInputSchema.parse(body);
  const store = db();
  const barberRef = store.collection(COLLECTIONS.barbers).doc(barberId);
  if (!(await barberRef.get()).exists) throw new ApiError(404, 'NOT_FOUND', 'Barber not found');
  const batch = store.batch();
  for (const d of input.days) {
    batch.set(barberRef.collection(COLLECTIONS.workingHours).doc(String(d.dayOfWeek)), {
      isOpen: d.isOpen,
      open: d.isOpen ? d.open : null,
      close: d.isOpen ? d.close : null,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
  batch.create(store.collection(COLLECTIONS.auditLog).doc(), {
    action: 'update',
    collection: 'workingHours',
    docId: barberId,
    uid: actor.uid,
    at: FieldValue.serverTimestamp(),
  });
  await batch.commit();
  return readWorkingHours(barberId);
}

const toBlocked = (d: FirebaseFirestore.DocumentSnapshot): BlockedTimeDTO => ({
  id: d.id,
  barberId: d.get('barberId'),
  start: (d.get('start') as Timestamp).toDate().toISOString(),
  end: (d.get('end') as Timestamp).toDate().toISOString(),
  reason: d.get('reason') ?? null,
});

export async function listBlocked(barberId: string): Promise<BlockedTimeDTO[]> {
  const snap = await db()
    .collection(COLLECTIONS.blockedTimes)
    .where('barberId', '==', barberId)
    .where('end', '>', Timestamp.fromMillis(Date.now() - 7 * 86_400_000))
    .orderBy('end', 'asc')
    .limit(200)
    .get();
  return snap.docs.map(toBlocked);
}

/** Blocking time that overlaps active bookings is refused with the list of conflicts (§4.3). */
export async function createBlocked(actor: RequestUser, barberId: string, body: unknown): Promise<BlockedTimeDTO> {
  const input = blockedTimeInputSchema.parse(body);
  const store = db();
  if (!(await store.collection(COLLECTIONS.barbers).doc(barberId).get()).exists)
    throw new ApiError(404, 'NOT_FOUND', 'Barber not found');
  const start = new Date(input.start);
  const end = new Date(input.end);
  const overlapping = await store
    .collection(COLLECTIONS.appointments)
    .where('barberId', '==', barberId)
    .where('status', 'in', ['pending', 'confirmed'])
    .where('start', '<', Timestamp.fromDate(end))
    .get();
  const conflicts = overlapping.docs.filter((d) => (d.get('end') as Timestamp).toDate() > start);
  if (conflicts.length) {
    throw new ApiError(
      409,
      'BOOKING_CONFLICT',
      'This period overlaps existing bookings; cancel or move them first',
      conflicts.map((d) => ({ id: d.id, start: (d.get('start') as Timestamp).toDate().toISOString() })),
    );
  }
  const ref = store.collection(COLLECTIONS.blockedTimes).doc();
  await ref.create({
    barberId,
    start: Timestamp.fromDate(start),
    end: Timestamp.fromDate(end),
    reason: input.reason,
    createdBy: actor.uid,
    createdAt: FieldValue.serverTimestamp(),
  });
  return toBlocked(await ref.get());
}

export async function deleteBlocked(barberId: string, id: string) {
  const ref = db().collection(COLLECTIONS.blockedTimes).doc(id);
  const snap = await ref.get();
  if (!snap.exists || snap.get('barberId') !== barberId) throw new ApiError(404, 'NOT_FOUND', 'Blocked time not found');
  await ref.delete();
}

/** Appointments of one chair in a business-day range. */
export async function rangeAppointments(barberId: string | null, from: string, to: string, tz: string, status?: string) {
  let query: FirebaseFirestore.Query = db().collection(COLLECTIONS.appointments);
  if (barberId) query = query.where('barberId', '==', barberId);
  if (status) query = query.where('status', '==', status);
  const snap = await query
    .where('start', '>=', Timestamp.fromDate(zonedToUtc(from, '00:00', tz)))
    .where('start', '<', Timestamp.fromDate(zonedToUtc(addDays(to, 1), '00:00', tz)))
    .orderBy('start', 'asc')
    .limit(1000)
    .get();
  return snap.docs;
}

export async function barberStats(barberId: string, from: string, to: string): Promise<BarberStatsDTO> {
  const settings = await loadSettings(db());
  const docs = await rangeAppointments(barberId, from, to, settings.timezone);
  const barber = (await db().collection(COLLECTIONS.barbers).doc(barberId).get()).data() as BarberDoc | undefined;
  const now = Date.now();
  const stats: BarberStatsDTO = {
    from,
    to,
    currency: settings.currency,
    completed: 0,
    noShow: 0,
    cancelled: 0,
    upcoming: 0,
    revenue: 0,
    rating: barber?.rating ?? null,
    ratingCount: barber?.ratingCount ?? 0,
  };
  for (const d of docs) {
    const a = d.data() as AppointmentDoc;
    if (a.status === 'completed') {
      stats.completed++;
      stats.revenue += a.serviceSnapshot.price;
    } else if (a.status === 'no_show') stats.noShow++;
    else if (a.status === 'cancelled') stats.cancelled++;
    else if (a.start.toMillis() >= now) stats.upcoming++;
  }
  return stats;
}

/** Customer cards for a barber: only people who booked this chair, only name and phone. */
async function barberCustomers(barberId: string) {
  const snap = await db()
    .collection(COLLECTIONS.appointments)
    .where('barberId', '==', barberId)
    .orderBy('start', 'desc')
    .limit(500)
    .get();
  const map = new Map<string, { id: string; name: string; phone: string | null; visits: number; lastVisit: string | null }>();
  for (const d of snap.docs) {
    const a = d.data() as AppointmentDoc;
    const entry = map.get(a.customerId) ?? {
      id: a.customerId,
      name: a.customerSnapshot.name,
      phone: a.customerSnapshot.phone,
      visits: 0,
      lastVisit: null,
    };
    if (a.status === 'completed') {
      entry.visits++;
      entry.lastVisit ??= a.start.toDate().toISOString();
    }
    map.set(a.customerId, entry);
  }
  return [...map.values()];
}

function ownBarberId(res: Response): string {
  const user = currentUser(res);
  if (!user.barberId) throw new ApiError(403, 'NO_BARBER_PROFILE', 'This account is not linked to a barber profile');
  return user.barberId;
}

export function barberRouter(): Router {
  const r = Router();
  r.use(authenticate, requireRole('barber'));

  r.get('/profile', async (_req, res) => {
    const doc = await db().collection(COLLECTIONS.barbers).doc(ownBarberId(res)).get();
    if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Barber profile not found');
    const b = doc.data() as BarberDoc;
    res.json({
      id: doc.id,
      slug: b.slug,
      fullName: b.fullName,
      title: b.title,
      rating: b.rating,
      ratingCount: b.ratingCount,
      isActive: b.isActive,
    });
  });

  r.get('/appointments', async (req, res) => {
    const q = dateRangeQuery.parse(req.query);
    const settings = await loadSettings(db());
    const docs = await rangeAppointments(ownBarberId(res), q.from, q.to, settings.timezone);
    res.set('Cache-Control', 'private, no-store').json(docs.map((d) => toAppointment(d, { withCustomer: true })));
  });

  r.post('/appointments/:id/status', async (req, res) => {
    const { status } = statusChangeSchema.parse(req.body);
    res.json(await changeStatus(currentUser(res), idParam.parse(req.params.id), status));
  });

  r.get('/working-hours', async (_req, res) => {
    res.json(await readWorkingHours(ownBarberId(res)));
  });
  r.put('/working-hours', async (req, res) => {
    res.json(await writeWorkingHours(currentUser(res), ownBarberId(res), req.body));
  });

  r.get('/blocked-times', async (_req, res) => {
    res.json(await listBlocked(ownBarberId(res)));
  });
  r.post('/blocked-times', async (req, res) => {
    res.status(201).json(await createBlocked(currentUser(res), ownBarberId(res), req.body));
  });
  r.delete('/blocked-times/:id', async (req, res) => {
    await deleteBlocked(ownBarberId(res), idParam.parse(req.params.id));
    res.status(204).end();
  });

  r.get('/stats', async (req, res) => {
    const q = dateRangeQuery.parse(req.query);
    res.json(await barberStats(ownBarberId(res), q.from, q.to));
  });

  r.get('/customers', async (_req, res) => {
    res.set('Cache-Control', 'private, no-store').json(await barberCustomers(ownBarberId(res)));
  });

  return r;
}
