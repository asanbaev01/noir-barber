import { setGlobalOptions } from 'firebase-functions/v2';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { createApp } from './app';
import { NOTIFICATION_SECRETS, REGION } from './config';
import { db } from './firebase';
import { processJob } from './notify/deliver';
import { tick } from './notify/scheduler';

setGlobalOptions({ region: REGION, maxInstances: 10 });

/** The REST API. Hosting rewrites /api/** here (firebase.json), so the site and the API share one origin. */
export const api = onRequest(
  { memory: '256MiB', timeoutSeconds: 60, concurrency: 80, invoker: 'public', secrets: NOTIFICATION_SECRETS },
  createApp(),
);

/** Delivers each notification job as soon as a booking transaction commits it (outbox). */
export const deliverNotification = onDocumentCreated(
  { document: 'notificationJobs/{jobId}', memory: '256MiB', secrets: NOTIFICATION_SECRETS },
  async (event) => {
    await processJob(db().doc(`notificationJobs/${event.params.jobId}`));
  },
);

/** Reminders and delivery retries. */
export const notificationTick = onSchedule(
  { schedule: 'every 5 minutes', timeZone: 'Asia/Bishkek', memory: '256MiB', secrets: NOTIFICATION_SECRETS },
  async () => {
    await tick();
  },
);
