/**
 * Calendar-day helpers in the business timezone (Asia/Bishkek by default).
 * Days are "YYYY-MM-DD" strings, exactly as the API expects them; no Date ever crosses a day boundary by accident.
 * The server stays the authority on what is bookable — these only build the date strip.
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** Today's calendar day in `timeZone`. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function toUtcDate(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
}

export function addDays(day: string, amount: number): string {
  const date = toUtcDate(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** 0 = Sunday … 6 = Saturday, for a calendar day (independent of the viewer's timezone). */
export function weekdayOf(day: string): number {
  return toUtcDate(day).getUTCDay();
}

/** A Date that formats as `day` in any timezone between UTC−11 and UTC+11 (noon UTC). */
export function dayToDate(day: string): Date {
  const date = toUtcDate(day);
  date.setUTCHours(12);
  return date;
}

export function isDay(value: unknown): value is string {
  // Round-trip check rejects impossible dates such as 2026-13-10 or 2026-02-30.
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;
}

/** The next `count` calendar days starting today in `timeZone`. */
export function upcomingDays(timeZone: string, count: number, now?: Date): string[] {
  const start = todayIn(timeZone, now);
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

/** Monday-first order of weekdays (0–6), as people in Kyrgyzstan read a week. */
export const WEEK_MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0] as const;

/** Offset (ms) of `timeZone` from UTC at the given instant. */
function offsetAt(timeZone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** Business-local wall time ("YYYY-MM-DD", "HH:mm") → UTC ISO instant, independent of the device's timezone. */
export function zonedToUtc(day: string, time: string, timeZone: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const guess = Date.UTC(y!, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0);
  let instant = guess - offsetAt(timeZone, new Date(guess));
  // Second pass settles DST edges (Asia/Bishkek has none, but the helper stays correct elsewhere).
  instant = guess - offsetAt(timeZone, new Date(instant));
  return new Date(instant).toISOString();
}

/** Monday of the week containing `day`. */
export function weekStart(day: string): string {
  return addDays(day, -((weekdayOf(day) + 6) % 7));
}
