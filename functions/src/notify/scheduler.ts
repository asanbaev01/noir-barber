import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { db } from '../firebase';
import type { AppointmentDoc } from '../appointments';
import { job } from './enqueue';
import { processJob } from './deliver';

const HOUR = 3_600_000;

/**
 * Runs every 5 minutes (Cloud Scheduler in production, the Functions emulator locally):
 *  - queues reminders 24 h and 2 h before confirmed appointments (idempotent flags on the appointment);
 *  - retries jobs whose backoff has elapsed.
 */
export async function tick(now = new Date()) {
  const store = db();
  const upcoming = await store
    .collection('appointments')
    .where('status', '==', 'confirmed')
    .where('start', '>', Timestamp.fromDate(now))
    .where('start', '<=', Timestamp.fromMillis(now.getTime() + 24 * HOUR))
    .get();
  let reminders = 0;
  for (const doc of upcoming.docs) {
    const a = doc.data() as AppointmentDoc;
    const left = a.start.toMillis() - now.getTime();
    const which = left <= 2 * HOUR ? 'h2' : 'h24';
    if (a.reminders?.[which]) continue;
    const created = await store.runTransaction(async (tx) => {
      const fresh = (await tx.get(doc.ref)).data() as AppointmentDoc;
      if (fresh.status !== 'confirmed' || fresh.reminders?.[which]) return false;
      tx.update(doc.ref, {
        [`reminders.${which}`]: true,
        ...(which === 'h2' ? { 'reminders.h24': true } : {}),
        updatedAt: FieldValue.serverTimestamp(),
      });
      tx.create(store.collection('notificationJobs').doc(), job('in_app', 'reminder', a.customerId, doc.id));
      if (a.customerSnapshot.email)
        tx.create(store.collection('notificationJobs').doc(), job('email', 'reminder', a.customerSnapshot.email, doc.id));
      return true;
    });
    if (created) reminders++;
  }

  const due = await store
    .collection('notificationJobs')
    .where('status', '==', 'queued')
    .where('nextAttemptAt', '<=', Timestamp.fromDate(now))
    .limit(100)
    .get();
  await Promise.all(due.docs.map((d) => processJob(d.ref)));
  return { reminders, retried: due.size };
}
