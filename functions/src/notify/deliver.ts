import { FieldValue, Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import type { Locale } from '@noir/shared';
import { db } from '../firebase';
import type { AppointmentDoc } from '../appointments';
import { localTimeLabel } from '../time';
import type { NotificationJobDoc } from './enqueue';
import { render } from './templates';

export const MAX_ATTEMPTS = 5;

/** Raised when a channel has no credentials: the job is marked skipped, never "sent". */
export class NotConfigured extends Error {}

type Rendered = ReturnType<typeof render>;

/** Channel adapters. Credentials come from the function's environment (Secret Manager in production). */
export const channels = {
  async in_app(job: NotificationJobDoc, msg: Rendered, link: string | null) {
    await db()
      .collection('notifications')
      .add({ userId: job.recipient, type: job.type, ...msg, link, read: false, createdAt: FieldValue.serverTimestamp() });
  },

  async email(job: NotificationJobDoc, msg: Rendered, link: string | null, locale: Locale) {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.NOTIFY_EMAIL_FROM;
    if (!key || !from) throw new NotConfigured('Email delivery is not configured (RESEND_API_KEY, NOTIFY_EMAIL_FROM)');
    const site = process.env.PUBLIC_SITE_URL ?? '';
    const html = `<div style="font-family:Georgia,serif;background:#0b0b0c;color:#f4efe6;padding:32px">
<p style="letter-spacing:.3em;color:#c9a45c;font-size:12px">NOIR — PREMIUM BARBER CLUB</p>
<h1 style="font-weight:400">${escapeHtml(msg.title[locale])}</h1><p>${escapeHtml(msg.body[locale])}</p>
${link && site ? `<p><a style="color:#c9a45c" href="${site}${link}">${site}${link}</a></p>` : ''}</div>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [job.recipient], subject: msg.title[locale], html }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}`);
  },

  async telegram(job: NotificationJobDoc, msg: Rendered, _link: string | null, locale: Locale) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const settings = (await db().doc('settings/private').get()).data() as { telegramChatIds?: string[] } | undefined;
    const chats = job.recipient === 'admins' ? (settings?.telegramChatIds ?? []) : [job.recipient];
    if (!token || chats.length === 0)
      throw new NotConfigured('Telegram delivery is not configured (TELEGRAM_BOT_TOKEN, chat ids)');
    for (const chat of chats) {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text: `${msg.title[locale]}\n${msg.body[locale]}` }),
      });
      if (!res.ok) throw new Error(`Telegram ${res.status}`);
    }
  },
};

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Claims a queued job (queued → processing) so concurrent runs never deliver it twice. */
async function claim(ref: DocumentReference): Promise<NotificationJobDoc | null> {
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const job = snap.data() as NotificationJobDoc | undefined;
    if (!job || job.status !== 'queued') return null;
    const due = job.nextAttemptAt instanceof Timestamp ? job.nextAttemptAt.toMillis() <= Date.now() : true;
    if (!due) return null;
    tx.update(ref, { status: 'processing', attempts: job.attempts + 1, updatedAt: FieldValue.serverTimestamp() });
    return { ...job, attempts: job.attempts + 1 };
  });
}

export async function processJob(ref: DocumentReference): Promise<void> {
  const job = await claim(ref);
  if (!job) return;
  try {
    const appointment = job.appointmentId
      ? ((await db().doc(`appointments/${job.appointmentId}`).get()).data() as AppointmentDoc | undefined)
      : undefined;
    const settings = (await db().doc('settings/public').get()).data() as { timezone?: string } | undefined;
    const tz = settings?.timezone ?? 'Asia/Bishkek';
    const msg = render(job.type, {
      service: appointment?.serviceSnapshot.name ?? { ky: '', ru: '', en: '' },
      barber: appointment?.barberSnapshot.fullName ?? '',
      when: appointment ? `${appointment.localDate} ${localTimeLabel(appointment.start.toDate(), tz)}` : '',
    });
    const isStaffRecipient = appointment && job.recipient === appointment.barberUserId;
    const link = job.appointmentId
      ? isStaffRecipient
        ? '/barber/appointments'
        : `/account/appointments/${job.appointmentId}`
      : null;
    const locale = await recipientLocale(job);
    await channels[job.channel](job, msg, link, locale);
    await ref.update({ status: 'sent', lastError: null, updatedAt: FieldValue.serverTimestamp() });
  } catch (error) {
    if (error instanceof NotConfigured) {
      await ref.update({
        status: 'skipped',
        lastError: `not_configured: ${error.message}`,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    const failed = job.attempts >= MAX_ATTEMPTS;
    logger.warn('Notification delivery failed', { job: ref.id, channel: job.channel, attempts: job.attempts, error: message });
    await ref.update({
      status: failed ? 'failed' : 'queued',
      lastError: message.slice(0, 500),
      // Exponential backoff: 2, 4, 8, 16 minutes.
      nextAttemptAt: Timestamp.fromMillis(Date.now() + 2 ** job.attempts * 60_000),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
}

async function recipientLocale(job: NotificationJobDoc): Promise<Locale> {
  if (job.channel === 'in_app' || job.channel === 'telegram') return 'ky';
  const users = await db().collection('users').where('email', '==', job.recipient).limit(1).get();
  const locale = users.docs[0]?.get('locale') as Locale | undefined;
  return locale ?? 'ky';
}
