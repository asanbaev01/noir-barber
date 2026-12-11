import { defineSecret, defineString } from 'firebase-functions/params';

/** One region for Functions, Firestore and Storage (docs/FIREBASE-ARCHITECTURE.md). */
export const REGION = 'europe-central2';

/**
 * Notification credentials live in Secret Manager. A Gen2 function only receives a secret it declares,
 * so every function that can deliver a notification (api: retry; trigger; scheduler) lists them.
 * The code reads them from process.env, where Functions injects declared secrets and params; when a value
 * is empty the channel is reported as "not configured" and its jobs are marked skipped.
 */
export const RESEND_API_KEY = defineSecret('RESEND_API_KEY');
export const TELEGRAM_BOT_TOKEN = defineSecret('TELEGRAM_BOT_TOKEN');
export const NOTIFICATION_SECRETS = [RESEND_API_KEY, TELEGRAM_BOT_TOKEN];

/** Non-secret parameters (stored by the CLI in functions/.env.<project> at deploy time). */
export const NOTIFY_EMAIL_FROM = defineString('NOTIFY_EMAIL_FROM', {
  default: '',
  description: 'Sender, e.g. "NOIR <noreply@your-domain>"',
});
export const PUBLIC_SITE_URL = defineString('PUBLIC_SITE_URL', { default: '', description: 'Site origin used in e-mail links' });
