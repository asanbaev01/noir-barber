import { describe, expect, it } from 'vitest';
import { addDays, dayToDate, isDay, todayIn, upcomingDays, weekdayOf } from './businessDate';

describe('businessDate', () => {
  it('uses the business timezone for "today", not the viewer’s', () => {
    // 2026-12-10 20:30 UTC is already 2026-12-11 02:30 in Bishkek (UTC+6).
    const now = new Date('2026-12-10T20:30:00Z');
    expect(todayIn('Asia/Bishkek', now)).toBe('2026-12-11');
    expect(todayIn('UTC', now)).toBe('2026-12-10');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('returns the weekday of a calendar day', () => {
    expect(weekdayOf('2026-12-10')).toBe(4); // Thursday
    expect(weekdayOf('2026-12-13')).toBe(0); // Sunday
  });

  it('builds a strip of upcoming days', () => {
    expect(upcomingDays('Asia/Bishkek', 3, new Date('2026-12-10T05:00:00Z'))).toEqual(['2026-12-10', '2026-12-11', '2026-12-12']);
  });

  it('formats a day as the same day in the business timezone', () => {
    const label = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bishkek', day: 'numeric' }).format(dayToDate('2026-12-10'));
    expect(label).toBe('10');
  });

  it('validates day strings', () => {
    expect(isDay('2026-12-10')).toBe(true);
    expect(isDay('2026-13-10')).toBe(false);
    expect(isDay('2026-02-30')).toBe(false);
    expect(isDay('10.12.2026')).toBe(false);
    expect(isDay(undefined)).toBe(false);
  });
});
