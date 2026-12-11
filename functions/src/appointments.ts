import { FieldValue, Timestamp, type DocumentReference, type DocumentSnapshot, type Transaction } from 'firebase-admin/firestore';
import { checkTransition, lockCells, type AppointmentDTO, type AppointmentStatus, type StatusChange } from '@noir/shared';
import type { CreateAppointmentInput } from '@noir/shared/schemas';
import type { RequestUser } from './auth';
import { ApiError } from './errors';
import { db } from './firebase';
import { enqueueNotifications, type NotificationType } from './notify/enqueue';
import { availability, loadSettings } from './slots';
import { COLLECTIONS, type BarberDoc } from './store';
import { localDay } from './time';

/**
 * Booking engine (docs/PHASE-1-PLAN.md §4.3, Firestore version).
 * Double booking is impossible because every booking creates one slotLocks/{barberId}_{cell} document per
 * 5-minute cell inside a transaction: two overlapping bookings always need a common cell, and Firestore
 * serialises the transactions, so exactly one can create it. The loser gets 409 SLOT_TAKEN.
 */
export const MAX_ACTIVE_BOOKINGS = 3;

export interface AppointmentDoc {
  customerId: string;
  barberId: string;
  serviceId: string;
  start: Timestamp;
  end: Timestamp;
  localDate: string;
  status: AppointmentStatus;
  serviceSnapshot: AppointmentDTO['service'];
  customerSnapshot: NonNullable<AppointmentDTO['customer']>;
  barberSnapshot: AppointmentDTO['barber'];
  barberUserId: string | null;
  notes: string | null;
  statusHistory: Array<{ status: AppointmentStatus; at: Timestamp; by: StatusChange['by'] }>;
  cancelledBy: StatusChange['by'] | null;
  reviewed: boolean;
  lockIds: string[];
  reminders: { h24: boolean; h2: boolean };
  isDemo?: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

const iso = (t: Timestamp | Date) => (t instanceof Date ? t : t.toDate()).toISOString();

export function toAppointment(doc: DocumentSnapshot, opts: { withCustomer: boolean }): AppointmentDTO {
  const a = doc.data() as AppointmentDoc;
  return {
    id: doc.id,
    status: a.status,
    start: iso(a.start),
    end: iso(a.end),
    localDate: a.localDate,
    service: a.serviceSnapshot,
    barber: a.barberSnapshot,
    ...(opts.withCustomer ? { customer: a.customerSnapshot } : {}),
    notes: a.notes,
    reviewed: a.reviewed,
    cancelledBy: a.cancelledBy ?? null,
    statusHistory: (a.statusHistory ?? []).map((h) => ({ status: h.status, at: iso(h.at), by: h.by })),
    createdAt: iso(a.createdAt),
  };
}

const actorOf = (role: RequestUser['role']): StatusChange['by'] => role;

export async function createAppointment(user: RequestUser, input: CreateAppointmentInput): Promise<AppointmentDTO> {
  const store = db();
  const start = new Date(input.start);
  if (Number.isNaN(start.getTime())) throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid start');

  const profileDoc = await store.doc(`users/${user.uid}`).get();
  const profile = profileDoc.data() as { name: string; email: string; phone: string | null } | undefined;
  if (!profile) throw new ApiError(403, 'PROFILE_REQUIRED', 'Complete your profile before booking');
  if (!profile.phone)
    throw new ApiError(400, 'PHONE_REQUIRED', 'A phone number is required to book', [{ path: 'phone', message: 'V.required' }]);

  const settings = await loadSettings(store);
  const date = localDay(start, settings.timezone);
  const { service, dto, freeAt } = await availability(store, { barberId: input.barberId, serviceId: input.serviceId, date });

  // The start must be one of the offered slots (grid, working hours, lead time, booking window).
  const slot = dto.slots.find((s) => s.start === start.toISOString());
  if (!slot) throw new ApiError(400, 'INVALID_SLOT', 'This time is not offered for booking');
  const candidates = freeAt(slot.start);
  if (!slot.available || candidates.length === 0) throw new ApiError(409, 'SLOT_TAKEN', 'This time has just been taken');

  const active = await store
    .collection(COLLECTIONS.appointments)
    .where('customerId', '==', user.uid)
    .where('status', 'in', ['pending', 'confirmed'])
    .where('start', '>', Timestamp.now())
    .count()
    .get();
  if (active.data().count >= MAX_ACTIVE_BOOKINGS) {
    throw new ApiError(409, 'TOO_MANY_BOOKINGS', `At most ${MAX_ACTIVE_BOOKINGS} upcoming bookings at a time`);
  }

  const end = new Date(start.getTime() + service.data.durationMin * 60_000);
  let lastError: unknown = null;
  for (const barberDoc of candidates) {
    try {
      return await reserve(barberDoc, { user, profile, start, end, date, service, input });
    } catch (error) {
      lastError = error;
      if (!(error instanceof ApiError && error.code === 'SLOT_TAKEN')) throw error;
      // "Any barber": try the next free barber.
    }
  }
  throw lastError ?? new ApiError(409, 'SLOT_TAKEN', 'This time has just been taken');
}

async function reserve(
  barberDoc: DocumentSnapshot,
  ctx: {
    user: RequestUser;
    profile: { name: string; email: string; phone: string | null };
    start: Date;
    end: Date;
    date: string;
    service: Awaited<ReturnType<typeof availability>>['service'];
    input: CreateAppointmentInput;
  },
): Promise<AppointmentDTO> {
  const store = db();
  const barber = barberDoc.data() as BarberDoc;
  const lockIds = lockCells(barberDoc.id, ctx.start, ctx.end);
  const lockRefs = lockIds.map((id) => store.collection('slotLocks').doc(id));
  const ref = store.collection(COLLECTIONS.appointments).doc();
  const now = Timestamp.now();

  try {
    await store.runTransaction(async (tx) => {
      const locks = await tx.getAll(...lockRefs);
      if (locks.some((l) => l.exists)) throw new ApiError(409, 'SLOT_TAKEN', 'This time has just been taken');
      // Blocked time added after the availability check.
      const blocked = await tx.get(
        store
          .collection(COLLECTIONS.blockedTimes)
          .where('barberId', '==', barberDoc.id)
          .where('start', '<', Timestamp.fromDate(ctx.end)),
      );
      if (blocked.docs.some((b) => b.get('end').toDate() > ctx.start))
        throw new ApiError(409, 'SLOT_TAKEN', 'This time is no longer available');

      for (const lock of lockRefs) tx.create(lock, { appointmentId: ref.id, barberId: barberDoc.id, createdAt: now });
      const doc: AppointmentDoc = {
        customerId: ctx.user.uid,
        barberId: barberDoc.id,
        serviceId: ctx.service.doc.id,
        start: Timestamp.fromDate(ctx.start),
        end: Timestamp.fromDate(ctx.end),
        localDate: ctx.date,
        status: 'pending',
        serviceSnapshot: {
          id: ctx.service.doc.id,
          name: ctx.service.data.name,
          price: ctx.service.data.price,
          currency: ctx.service.data.currency,
          durationMin: ctx.service.data.durationMin,
        },
        customerSnapshot: { id: ctx.user.uid, name: ctx.profile.name, phone: ctx.profile.phone, email: ctx.profile.email },
        barberSnapshot: { id: barberDoc.id, slug: barber.slug, fullName: barber.fullName },
        barberUserId: barber.userId ?? null,
        notes: ctx.input.notes?.trim() || null,
        statusHistory: [{ status: 'pending', at: now, by: 'customer' }],
        cancelledBy: null,
        reviewed: false,
        lockIds,
        // A booking made less than 24 h / 2 h ahead does not need that reminder.
        reminders: {
          h24: ctx.start.getTime() - Date.now() <= 24 * 3_600_000,
          h2: ctx.start.getTime() - Date.now() <= 2 * 3_600_000,
        },
        createdAt: now,
        updatedAt: now,
      };
      tx.create(ref, doc);
      enqueueNotifications(tx, 'booking_created', ref.id, doc);
    });
  } catch (error) {
    // Lost the race on a lock document created by a concurrent transaction.
    if ((error as { code?: number }).code === 6) throw new ApiError(409, 'SLOT_TAKEN', 'This time has just been taken');
    throw error;
  }
  return toAppointment(await ref.get(), { withCustomer: false });
}

const NOTIFY_ON: Partial<Record<AppointmentStatus, NotificationType>> = {
  confirmed: 'booking_confirmed',
  cancelled: 'booking_cancelled',
  completed: 'booking_completed',
};

/**
 * Status change with ownership and state-machine checks. Releasing statuses (cancelled, no_show)
 * delete the slot locks in the same transaction, so the time becomes bookable again atomically.
 */
export async function changeStatus(actor: RequestUser, id: string, to: AppointmentStatus): Promise<AppointmentDTO> {
  const store = db();
  const settings = await loadSettings(store);
  const ref: DocumentReference = store.collection(COLLECTIONS.appointments).doc(id);
  await store.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const a = snap.data() as AppointmentDoc | undefined;
    if (!a) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
    assertCanSee(actor, a);
    const problem = checkTransition(a.status, to, {
      role: actor.role,
      start: a.start.toDate(),
      now: new Date(),
      cancellationWindowHours: settings.booking.cancellationWindowHours,
    });
    if (problem === 'FORBIDDEN') throw new ApiError(403, 'FORBIDDEN', 'Not allowed for this role');
    if (problem === 'CANCELLATION_WINDOW') {
      throw new ApiError(
        409,
        'CANCELLATION_WINDOW',
        `Bookings can be cancelled up to ${settings.booking.cancellationWindowHours} h before the start`,
      );
    }
    if (problem === 'NOT_STARTED') throw new ApiError(409, 'NOT_STARTED', 'The appointment has not started yet');
    if (problem) throw new ApiError(409, 'INVALID_TRANSITION', `Cannot change ${a.status} to ${to}`);

    const now = Timestamp.now();
    tx.update(ref, {
      status: to,
      statusHistory: FieldValue.arrayUnion({ status: to, at: now, by: actorOf(actor.role) }),
      ...(to === 'cancelled' ? { cancelledBy: actorOf(actor.role) } : {}),
      ...(to === 'cancelled' || to === 'no_show' ? { lockIds: [] } : {}),
      updatedAt: now,
    });
    if (to === 'cancelled' || to === 'no_show') {
      for (const lockId of a.lockIds ?? []) tx.delete(store.collection('slotLocks').doc(lockId));
    }
    const type = NOTIFY_ON[to];
    if (type) enqueueNotifications(tx, type, id, a, actor.role);
    audit(tx, actor, `status:${to}`, id);
  });
  return toAppointment(await ref.get(), { withCustomer: actor.role !== 'customer' });
}

/** Customers see their own bookings, barbers their own chair, admins everything. */
export function assertCanSee(actor: RequestUser, a: Pick<AppointmentDoc, 'customerId' | 'barberId'>) {
  if (actor.role === 'admin') return;
  if (actor.role === 'customer' && a.customerId === actor.uid) return;
  if (actor.role === 'barber' && actor.barberId && a.barberId === actor.barberId) return;
  throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
}

function audit(tx: Transaction, actor: RequestUser, action: string, id: string) {
  tx.create(db().collection(COLLECTIONS.auditLog).doc(), {
    action,
    collection: COLLECTIONS.appointments,
    docId: id,
    uid: actor.uid,
    at: FieldValue.serverTimestamp(),
  });
}
