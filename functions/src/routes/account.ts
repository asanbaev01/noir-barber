import { Router } from 'express';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import type { MyReviewDTO, NotificationDTO } from '@noir/shared';
import { createAppointmentSchema, reviewInputSchema } from '@noir/shared/schemas';
import { assertCanSee, changeStatus, createAppointment, toAppointment, type AppointmentDoc } from '../appointments';
import { authenticate, currentUser, requireRole } from '../auth';
import { ApiError } from '../errors';
import { db } from '../firebase';
import { pageQuery, paginate } from '../pagination';
import { rateLimit } from '../rateLimit';
import { COLLECTIONS, toBarber, type ReviewDoc } from '../store';

/**
 * Customer area (Phases 6–7): booking, own appointments, cancellation, reviews, favourites, notifications.
 * Every query is scoped to the caller's uid from the verified token; ids in the URL never widen access.
 */
const idParam = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

export function toMyReview(doc: FirebaseFirestore.DocumentSnapshot): MyReviewDTO {
  const r = doc.data() as ReviewDoc;
  return {
    id: doc.id,
    appointmentId: doc.id,
    rating: r.rating,
    comment: r.comment,
    status: r.status,
    barber: r.barber,
    serviceName: r.serviceName,
    createdAt: r.createdAt.toDate().toISOString(),
  };
}

export function accountRouter(): Router {
  const r = Router();

  r.post(
    '/appointments',
    authenticate,
    requireRole('customer'),
    rateLimit({ name: 'book', windowMs: 10 * 60_000, max: 20, key: (_req, res) => currentUser(res).uid }),
    async (req, res) => {
      const input = createAppointmentSchema.parse(req.body);
      const appointment = await createAppointment(currentUser(res), input);
      res.status(201).json({ appointment });
    },
  );

  const me = Router();
  me.use(authenticate);

  me.get('/appointments', async (req, res) => {
    const user = currentUser(res);
    const q = pageQuery(10, 50)
      .extend({ scope: z.enum(['upcoming', 'history']).default('upcoming') })
      .parse(req.query);
    const now = Timestamp.now();
    const base = db().collection(COLLECTIONS.appointments).where('customerId', '==', user.uid);
    const query =
      q.scope === 'upcoming'
        ? base.where('status', 'in', ['pending', 'confirmed']).where('start', '>=', now).orderBy('start', 'asc')
        : base.where('start', '<', now).orderBy('start', 'desc');
    const page = await paginate(query, q, (d) => toAppointment(d, { withCustomer: false }));
    if (q.scope === 'history') {
      // Cancelled future bookings belong to history too.
      const cancelledAhead = await base
        .where('status', 'in', ['cancelled', 'no_show'])
        .where('start', '>=', now)
        .orderBy('start', 'desc')
        .get();
      if (q.page === 1 && cancelledAhead.size) {
        page.data = [...cancelledAhead.docs.map((d) => toAppointment(d, { withCustomer: false })), ...page.data];
        page.meta.total += cancelledAhead.size;
      }
    }
    res.set('Cache-Control', 'private, no-store').json(page);
  });

  me.get('/appointments/:id', async (req, res) => {
    const user = currentUser(res);
    const doc = await db().collection(COLLECTIONS.appointments).doc(idParam.parse(req.params.id)).get();
    if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
    assertCanSee(user, doc.data() as AppointmentDoc);
    res.set('Cache-Control', 'private, no-store').json(toAppointment(doc, { withCustomer: false }));
  });

  me.post('/appointments/:id/cancel', async (req, res) => {
    const user = currentUser(res);
    if (user.role !== 'customer') throw new ApiError(403, 'FORBIDDEN', 'Use the staff dashboard');
    res.json(await changeStatus(user, idParam.parse(req.params.id), 'cancelled'));
  });

  me.post(
    '/appointments/:id/review',
    rateLimit({ name: 'review', windowMs: 60 * 60_000, max: 20, key: (_req, res) => currentUser(res).uid }),
    async (req, res) => {
      const user = currentUser(res);
      const id = idParam.parse(req.params.id);
      const input = reviewInputSchema.parse(req.body);
      const store = db();
      const appointmentRef = store.collection(COLLECTIONS.appointments).doc(id);
      const reviewRef = store.collection(COLLECTIONS.reviews).doc(id);
      const profile = (await store.doc(`users/${user.uid}`).get()).data() as { name?: string } | undefined;
      await store.runTransaction(async (tx) => {
        const snap = await tx.get(appointmentRef);
        const a = snap.data() as AppointmentDoc | undefined;
        if (!a || a.customerId !== user.uid) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
        if (a.status !== 'completed') throw new ApiError(409, 'NOT_COMPLETED', 'Only completed visits can be reviewed');
        if (a.reviewed || (await tx.get(reviewRef)).exists)
          throw new ApiError(409, 'ALREADY_REVIEWED', 'This visit already has a review');
        const review: Omit<ReviewDoc, 'createdAt'> & { createdAt: FieldValue } = {
          rating: input.rating,
          comment: input.comment,
          // Public name: first name only.
          authorName: (profile?.name ?? a.customerSnapshot.name).trim().split(/\s+/)[0] ?? '',
          customerId: user.uid,
          barberId: a.barberId,
          barber: a.barberSnapshot,
          serviceName: a.serviceSnapshot.name,
          status: 'pending',
          createdAt: FieldValue.serverTimestamp(),
        };
        tx.create(reviewRef, review);
        tx.update(appointmentRef, { reviewed: true, updatedAt: FieldValue.serverTimestamp() });
      });
      res.status(201).json(toMyReview(await reviewRef.get()));
    },
  );

  me.get('/reviews', async (_req, res) => {
    const user = currentUser(res);
    const snap = await db()
      .collection(COLLECTIONS.reviews)
      .where('customerId', '==', user.uid)
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get();
    res.set('Cache-Control', 'private, no-store').json(snap.docs.map(toMyReview));
  });

  me.get('/favorites', async (_req, res) => {
    const user = currentUser(res);
    const ids = ((await db().doc(`users/${user.uid}`).get()).get('favoriteBarberIds') as string[] | undefined) ?? [];
    if (ids.length === 0) {
      res.json([]);
      return;
    }
    const docs = await db().getAll(...ids.map((id) => db().collection(COLLECTIONS.barbers).doc(id)));
    res.set('Cache-Control', 'private, no-store').json(docs.filter((d) => d.exists && d.get('isActive') === true).map(toBarber));
  });

  me.put('/favorites/:barberId', async (req, res) => {
    const user = currentUser(res);
    const barberId = idParam.parse(req.params.barberId);
    const barber = await db().collection(COLLECTIONS.barbers).doc(barberId).get();
    if (!barber.exists || barber.get('isActive') !== true) throw new ApiError(404, 'NOT_FOUND', 'Barber not found');
    const ref = db().doc(`users/${user.uid}`);
    const current = ((await ref.get()).get('favoriteBarberIds') as string[] | undefined) ?? [];
    if (!current.includes(barberId) && current.length >= 20)
      throw new ApiError(409, 'TOO_MANY_FAVORITES', 'At most 20 favourites');
    await ref.set({ favoriteBarberIds: FieldValue.arrayUnion(barberId) }, { merge: true });
    res.status(204).end();
  });

  me.delete('/favorites/:barberId', async (req, res) => {
    const user = currentUser(res);
    await db()
      .doc(`users/${user.uid}`)
      .set({ favoriteBarberIds: FieldValue.arrayRemove(idParam.parse(req.params.barberId)) }, { merge: true });
    res.status(204).end();
  });

  me.get('/notifications', async (_req, res) => {
    const user = currentUser(res);
    const snap = await db()
      .collection('notifications')
      .where('userId', '==', user.uid)
      .orderBy('createdAt', 'desc')
      .limit(30)
      .get();
    const data: NotificationDTO[] = snap.docs.map((d) => ({
      id: d.id,
      type: d.get('type'),
      title: d.get('title'),
      body: d.get('body'),
      link: d.get('link') ?? null,
      read: d.get('read') === true,
      createdAt: (d.get('createdAt') as Timestamp | undefined)?.toDate().toISOString() ?? new Date().toISOString(),
    }));
    res.set('Cache-Control', 'private, no-store').json(data);
  });

  me.post('/notifications/read', async (_req, res) => {
    const user = currentUser(res);
    const unread = await db()
      .collection('notifications')
      .where('userId', '==', user.uid)
      .where('read', '==', false)
      .limit(200)
      .get();
    const batch = db().batch();
    unread.docs.forEach((d) => batch.update(d.ref, { read: true }));
    await batch.commit();
    res.status(204).end();
  });

  r.use('/me', me);
  return r;
}
