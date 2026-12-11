import { Router } from 'express';
import { AggregateField, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import type {
  AdminReviewDTO,
  AnalyticsDTO,
  AppointmentStatusValue,
  CustomerSummaryDTO,
  NotificationJobDTO,
  StaffAccountDTO,
} from '@noir/shared';
import { APPOINTMENT_STATUSES } from '@noir/shared';
import { dateRangeQuery, reviewModerationSchema, staffAccountSchema, statusChangeSchema } from '@noir/shared/schemas';
import { changeStatus, toAppointment, type AppointmentDoc } from '../appointments';
import { currentUser } from '../auth';
import { ApiError } from '../errors';
import { adminAuth, db } from '../firebase';
import { job } from '../notify/enqueue';
import { processJob } from '../notify/deliver';
import { tick } from '../notify/scheduler';
import { pageQuery, paginate } from '../pagination';
import { loadSettings } from '../slots';
import { COLLECTIONS, type BarberDoc, type ReviewDoc } from '../store';
import { addDays, zonedToUtc } from '../time';
import { toMyReview } from './account';
import {
  barberStats,
  createBlocked,
  deleteBlocked,
  listBlocked,
  rangeAppointments,
  readWorkingHours,
  writeWorkingHours,
} from './staff';

/** Admin operations beyond catalogue CRUD (Phases 8–10). Mounted under /admin behind the admin role check. */
const idParam = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const iso = (t: unknown) => (t instanceof Timestamp ? t.toDate().toISOString() : null);

/** Recomputes a barber's public rating from approved reviews (server-side only, never from the client). */
export async function recomputeRating(barberId: string) {
  const approved = db().collection(COLLECTIONS.reviews).where('barberId', '==', barberId).where('status', '==', 'approved');
  const agg = await approved.aggregate({ n: AggregateField.count(), total: AggregateField.sum('rating') }).get();
  const { n, total } = agg.data();
  await db()
    .collection(COLLECTIONS.barbers)
    .doc(barberId)
    .update({
      rating: n ? Math.round(((total ?? 0) / n) * 10) / 10 : null,
      ratingCount: n,
      updatedAt: FieldValue.serverTimestamp(),
    });
}

export function adminOpsRouter(): Router {
  const r = Router();

  // ── Appointments ────────────────────────────────────────────────────────────────────────────
  r.get('/appointments', async (req, res) => {
    const q = dateRangeQuery
      .and(z.object({ barberId: idParam.optional(), status: z.enum(APPOINTMENT_STATUSES).optional() }))
      .parse(req.query);
    const settings = await loadSettings(db());
    const docs = await rangeAppointments(q.barberId ?? null, q.from, q.to, settings.timezone, q.status);
    res.set('Cache-Control', 'private, no-store').json(docs.map((d) => toAppointment(d, { withCustomer: true })));
  });

  r.get('/appointments/:id', async (req, res) => {
    const doc = await db().collection(COLLECTIONS.appointments).doc(idParam.parse(req.params.id)).get();
    if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
    res.json(toAppointment(doc, { withCustomer: true }));
  });

  r.post('/appointments/:id/status', async (req, res) => {
    const { status } = statusChangeSchema.parse(req.body);
    res.json(await changeStatus(currentUser(res), idParam.parse(req.params.id), status));
  });

  // ── Customers ───────────────────────────────────────────────────────────────────────────────
  r.get('/customers', async (req, res) => {
    const q = pageQuery(25, 100)
      .extend({ search: z.string().trim().toLowerCase().max(80).optional() })
      .parse(req.query);
    const base = db().collection('users').where('role', '==', 'customer');
    const summarize = async (d: FirebaseFirestore.QueryDocumentSnapshot): Promise<CustomerSummaryDTO> => {
      const appts = await db()
        .collection(COLLECTIONS.appointments)
        .where('customerId', '==', d.id)
        .orderBy('start', 'desc')
        .limit(200)
        .get();
      const completed = appts.docs.filter((a) => a.get('status') === 'completed');
      return {
        id: d.id,
        name: d.get('name'),
        email: d.get('email'),
        phone: d.get('phone') ?? null,
        appointments: appts.size,
        completed: completed.length,
        lastVisit: completed[0] ? iso(completed[0].get('start')) : null,
        createdAt: iso(d.get('createdAt')),
        disabled: d.get('disabled') === true,
      };
    };
    if (q.search) {
      // Small-business scale: filter in memory over at most 2000 customers.
      const all = await base.limit(2000).get();
      const hits = all.docs.filter((d) =>
        `${d.get('name')} ${d.get('email')} ${d.get('phone') ?? ''}`.toLowerCase().includes(q.search!),
      );
      const slice = hits.slice((q.page - 1) * q.limit, q.page * q.limit);
      res.json({
        data: await Promise.all(slice.map(summarize)),
        meta: { page: q.page, limit: q.limit, total: hits.length, pages: Math.ceil(hits.length / q.limit) },
      });
      return;
    }
    const page = await paginate(base.orderBy('createdAt', 'desc'), q, (d) => d);
    res.json({ data: await Promise.all(page.data.map(summarize)), meta: page.meta });
  });

  r.post('/customers/:id/disabled', async (req, res) => {
    const id = idParam.parse(req.params.id);
    const { disabled } = z.object({ disabled: z.boolean() }).strict().parse(req.body);
    const ref = db().doc(`users/${id}`);
    const snap = await ref.get();
    if (!snap.exists || snap.get('role') !== 'customer') throw new ApiError(404, 'NOT_FOUND', 'Customer not found');
    await adminAuth().updateUser(id, { disabled });
    if (disabled) await adminAuth().revokeRefreshTokens(id);
    await ref.update({ disabled, updatedAt: FieldValue.serverTimestamp() });
    res.status(204).end();
  });

  // ── Barber staff accounts, hours, blocked time, stats ──────────────────────────────────────
  r.post('/barbers/:id/account', async (req, res) => {
    const barberId = idParam.parse(req.params.id);
    const { email } = staffAccountSchema.parse(req.body);
    const barberRef = db().collection(COLLECTIONS.barbers).doc(barberId);
    const barber = (await barberRef.get()).data() as BarberDoc | undefined;
    if (!barber) throw new ApiError(404, 'NOT_FOUND', 'Barber not found');
    if (barber.userId) throw new ApiError(409, 'ACCOUNT_EXISTS', 'This barber already has an account');
    let uid: string;
    try {
      // Random throwaway password; the barber sets their own through the one-time link.
      const password = `${crypto.randomUUID()}Aa1!`;
      uid = (await adminAuth().createUser({ email, password, displayName: barber.fullName, emailVerified: false })).uid;
    } catch (error) {
      if ((error as { code?: string }).code === 'auth/email-already-exists') {
        throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists', [
          { path: 'email', message: 'auth.errors.emailTaken' },
        ]);
      }
      throw error;
    }
    await adminAuth().setCustomUserClaims(uid, { role: 'barber', barberId });
    await db().doc(`users/${uid}`).set({
      name: barber.fullName,
      email,
      phone: null,
      role: 'barber',
      barberId,
      favoriteBarberIds: [],
      createdAt: FieldValue.serverTimestamp(),
    });
    await barberRef.update({ userId: uid, updatedAt: FieldValue.serverTimestamp() });
    // Without an email action configuration this can fail; the barber can then use “Forgot password?”.
    const setupLink = await adminAuth()
      .generatePasswordResetLink(email)
      .catch(() => null);
    const body: StaffAccountDTO = { barberId, userId: uid, email, setupLink };
    res.status(201).json(body);
  });

  r.get('/barbers/:id/working-hours', async (req, res) => {
    res.json(await readWorkingHours(idParam.parse(req.params.id)));
  });
  r.put('/barbers/:id/working-hours', async (req, res) => {
    res.json(await writeWorkingHours(currentUser(res), idParam.parse(req.params.id), req.body));
  });
  r.get('/barbers/:id/blocked-times', async (req, res) => {
    res.json(await listBlocked(idParam.parse(req.params.id)));
  });
  r.post('/barbers/:id/blocked-times', async (req, res) => {
    res.status(201).json(await createBlocked(currentUser(res), idParam.parse(req.params.id), req.body));
  });
  r.delete('/barbers/:id/blocked-times/:blockedId', async (req, res) => {
    await deleteBlocked(idParam.parse(req.params.id), idParam.parse(req.params.blockedId));
    res.status(204).end();
  });
  r.get('/barbers/:id/stats', async (req, res) => {
    const q = dateRangeQuery.parse(req.query);
    res.json(await barberStats(idParam.parse(req.params.id), q.from, q.to));
  });

  // ── Reviews moderation ──────────────────────────────────────────────────────────────────────
  r.get('/reviews', async (req, res) => {
    const q = pageQuery(20, 100)
      .extend({ status: z.enum(['pending', 'approved', 'rejected']).default('pending') })
      .parse(req.query);
    const query = db().collection(COLLECTIONS.reviews).where('status', '==', q.status).orderBy('createdAt', 'desc');
    res.json(
      await paginate(query, q, (d): AdminReviewDTO => ({ ...toMyReview(d), authorName: (d.data() as ReviewDoc).authorName })),
    );
  });

  r.patch('/reviews/:id', async (req, res) => {
    const id = idParam.parse(req.params.id);
    const { status } = reviewModerationSchema.parse(req.body);
    const ref = db().collection(COLLECTIONS.reviews).doc(id);
    const actor = currentUser(res);
    const review = await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const r = snap.data() as ReviewDoc | undefined;
      if (!r) throw new ApiError(404, 'NOT_FOUND', 'Review not found');
      tx.update(ref, { status, moderatedAt: FieldValue.serverTimestamp(), moderatedBy: actor.uid });
      if (status === 'approved' && r.status !== 'approved') {
        tx.create(db().collection('notificationJobs').doc(), job('in_app', 'review_published', r.customerId, id));
      }
      return r;
    });
    await recomputeRating(review.barberId);
    res.json({ ...toMyReview(await ref.get()), authorName: review.authorName });
  });

  // ── Notifications log ───────────────────────────────────────────────────────────────────────
  r.get('/notifications', async (req, res) => {
    const q = pageQuery(30, 100)
      .extend({ status: z.enum(['queued', 'processing', 'sent', 'failed', 'skipped']).optional() })
      .parse(req.query);
    let query: FirebaseFirestore.Query = db().collection('notificationJobs');
    if (q.status) query = query.where('status', '==', q.status);
    const page = await paginate(query.orderBy('createdAt', 'desc'), q, (d): NotificationJobDTO => ({
      id: d.id,
      channel: d.get('channel'),
      type: d.get('type'),
      recipient: d.get('channel') === 'email' ? maskEmail(d.get('recipient')) : d.get('channel'),
      status: d.get('status'),
      attempts: d.get('attempts') ?? 0,
      lastError: d.get('lastError') ?? null,
      createdAt: iso(d.get('createdAt')) ?? '',
      updatedAt: iso(d.get('updatedAt')) ?? '',
    }));
    const channels = {
      email: Boolean(process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL_FROM),
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      in_app: true,
    };
    res.json({ ...page, channels });
  });

  r.post('/notifications/:id/retry', async (req, res) => {
    const ref = db().collection('notificationJobs').doc(idParam.parse(req.params.id));
    const snap = await ref.get();
    if (!snap.exists) throw new ApiError(404, 'NOT_FOUND', 'Job not found');
    if (!['failed', 'skipped'].includes(snap.get('status')))
      throw new ApiError(409, 'NOT_RETRYABLE', 'Only failed or skipped jobs can be retried');
    await ref.update({ status: 'queued', attempts: 0, nextAttemptAt: Timestamp.now(), updatedAt: FieldValue.serverTimestamp() });
    await processJob(ref);
    res.status(204).end();
  });

  /** Runs the reminder/retry scheduler now (the emulator does not fire schedules by itself). */
  r.post('/notifications/tick', async (_req, res) => {
    res.json(await tick());
  });

  // ── Private settings (Telegram chat ids for staff alerts) ──────────────────────────────────
  r.get('/settings/private', async (_req, res) => {
    const doc = await db().doc('settings/private').get();
    res.json({ telegramChatIds: (doc.get('telegramChatIds') as string[] | undefined) ?? [] });
  });
  r.put('/settings/private', async (req, res) => {
    const input = z
      .object({ telegramChatIds: z.array(z.string().regex(/^-?\d{3,20}$/)).max(10) })
      .strict()
      .parse(req.body);
    await db()
      .doc('settings/private')
      .set({ ...input, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    res.json(input);
  });

  // ── Analytics ───────────────────────────────────────────────────────────────────────────────
  r.get('/analytics', async (req, res) => {
    const q = dateRangeQuery.parse(req.query);
    if (addDays(q.from, 366) < q.to) throw new ApiError(400, 'RANGE_TOO_LARGE', 'At most one year at a time');
    const settings = await loadSettings(db());
    const docs = await rangeAppointments(null, q.from, q.to, settings.timezone);
    const counts = Object.fromEntries(APPOINTMENT_STATUSES.map((s) => [s, 0])) as Record<AppointmentStatusValue, number>;
    const byDay = new Map<string, { date: string; revenue: number; appointments: number }>();
    for (let d = q.from; d <= q.to; d = addDays(d, 1)) byDay.set(d, { date: d, revenue: 0, appointments: 0 });
    const byBarber = new Map<string, AnalyticsDTO['byBarber'][number]>();
    const byService = new Map<string, AnalyticsDTO['byService'][number]>();
    let revenue = 0;
    for (const d of docs) {
      const a = d.data() as AppointmentDoc;
      counts[a.status]++;
      const day = byDay.get(a.localDate);
      if (day) day.appointments++;
      const b = byBarber.get(a.barberId) ?? { barber: a.barberSnapshot, revenue: 0, completed: 0, total: 0 };
      b.total++;
      if (a.status === 'completed') {
        // Revenue is the price snapshot of completed visits only.
        revenue += a.serviceSnapshot.price;
        if (day) day.revenue += a.serviceSnapshot.price;
        b.revenue += a.serviceSnapshot.price;
        b.completed++;
        const s = byService.get(a.serviceSnapshot.id) ?? {
          id: a.serviceSnapshot.id,
          name: a.serviceSnapshot.name,
          revenue: 0,
          completed: 0,
        };
        s.revenue += a.serviceSnapshot.price;
        s.completed++;
        byService.set(a.serviceSnapshot.id, s);
      }
      byBarber.set(a.barberId, b);
    }
    const newCustomers = await db()
      .collection('users')
      .where('role', '==', 'customer')
      .where('createdAt', '>=', Timestamp.fromDate(zonedToUtc(q.from, '00:00', settings.timezone)))
      .where('createdAt', '<', Timestamp.fromDate(zonedToUtc(addDays(q.to, 1), '00:00', settings.timezone)))
      .count()
      .get();
    const body: AnalyticsDTO = {
      from: q.from,
      to: q.to,
      currency: settings.currency,
      revenue,
      appointments: counts,
      total: docs.length,
      averageTicket: counts.completed ? Math.round(revenue / counts.completed) : null,
      newCustomers: newCustomers.data().count,
      byDay: [...byDay.values()],
      byBarber: [...byBarber.values()].sort((a, b) => b.revenue - a.revenue),
      byService: [...byService.values()].sort((a, b) => b.revenue - a.revenue),
    };
    res.set('Cache-Control', 'private, no-store').json(body);
  });

  return r;
}

function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!name || !domain) return '***';
  return `${name.slice(0, 2)}***@${domain}`;
}
