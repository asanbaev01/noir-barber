import { describe, expect, it } from 'vitest';
import { addDays, isDay, localDay, localTimeLabel, weekday, zonedToUtc } from './time';

const TZ = 'Asia/Bishkek'; // UTC+6, no DST

describe('time', () => {
  it('validates calendar days', () => {
    expect(isDay('2026-02-28')).toBe(true);
    expect(isDay('2026-02-29')).toBe(false);
    expect(isDay('2028-02-29')).toBe(true);
    expect(isDay('2026-13-01')).toBe(false);
    expect(isDay('26-01-01')).toBe(false);
  });

  it('converts business wall-clock to UTC', () => {
    expect(zonedToUtc('2026-12-11', '10:00', TZ).toISOString()).toBe('2026-12-11T04:00:00.000Z');
    expect(zonedToUtc('2026-12-11', '00:00', TZ).toISOString()).toBe('2026-12-10T18:00:00.000Z');
  });

  it('handles DST zones', () => {
    // Europe/Berlin switches to UTC+2 on 2026-03-29.
    expect(zonedToUtc('2026-03-28', '12:00', 'Europe/Berlin').toISOString()).toBe('2026-03-28T11:00:00.000Z');
    expect(zonedToUtc('2026-03-30', '12:00', 'Europe/Berlin').toISOString()).toBe('2026-03-30T10:00:00.000Z');
  });

  it('derives the local day and label across midnight', () => {
    const late = new Date('2026-12-31T19:30:00Z'); // 01:30 on Jan 1 in Bishkek
    expect(localDay(late, TZ)).toBe('2027-01-01');
    expect(localTimeLabel(late, TZ)).toBe('01:30');
  });

  it('adds days across month and year boundaries and finds weekdays', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(weekday('2026-12-13')).toBe(0); // Sunday
    expect(weekday('2026-12-11')).toBe(5); // Friday
  });
});
