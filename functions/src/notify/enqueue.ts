import { FieldValue, type Transaction } from 'firebase-admin/firestore';
import type { Role } from '@noir/shared';
import { db } from '../firebase';
import type { AppointmentDoc } from '../appointments';
import type { NotificationType } from './templates';

export type { NotificationType } from './templates';

/**
 * Outbox (docs/PHASE-1-PLAN.md §5): booking transactions only *insert* notificationJobs documents, so
 * delivery can never block or roll back a booking. The onDocumentCreated trigger and the scheduler deliver them.
 */
export interface NotificationJobDoc {
  channel: 'in_app' | 'email' | 'telegram';
  type: NotificationType;
  /** uid for in_app, address for email, chat id or "admins" for telegram. */
  recipient: string;
  appointmentId: string | null;
  status: 'queued' | 'processing' | 'sent' | 'failed' | 'skipped';
  attempts: number;
  nextAttemptAt: FirebaseFirestore.Timestamp | FieldValue;
  lastError: string | null;
  createdAt: FieldValue;
  updatedAt: FieldValue;
}

export function job(
  channel: NotificationJobDoc['channel'],
  type: NotificationType,
  recipient: string,
  appointmentId: string | null,
): NotificationJobDoc {
  return {
    channel,
    type,
    recipient,
    appointmentId,
    status: 'queued',
    attempts: 0,
    nextAttemptAt: FieldValue.serverTimestamp(),
    lastError: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
}

/** Who hears about what: the customer always (in-app + email); the barber about new and cancelled bookings; admins via Telegram. */
export function enqueueNotifications(
  tx: Transaction,
  type: NotificationType,
  appointmentId: string,
  a: AppointmentDoc,
  actor: Role = 'customer',
) {
  const jobs = db().collection('notificationJobs');
  const add = (j: NotificationJobDoc) => tx.create(jobs.doc(), j);
  if (type !== 'booking_created' || actor === 'customer') {
    add(job('in_app', type, a.customerId, appointmentId));
    if (a.customerSnapshot.email) add(job('email', type, a.customerSnapshot.email, appointmentId));
  }
  if ((type === 'booking_created' || type === 'booking_cancelled') && a.barberUserId && actor !== 'barber') {
    add(job('in_app', type, a.barberUserId, appointmentId));
  }
  if (type === 'booking_created' || type === 'booking_cancelled') add(job('telegram', type, 'admins', appointmentId));
}
