import { describe, expect, it } from 'vitest';
import { formatKyrgyzDate } from './kyDate';

// 2026-12-10 09:30 UTC = 15:30 in Bishkek (UTC+6), a Thursday.
const d = new Date(Date.UTC(2026, 11, 10, 9, 30));

describe('formatKyrgyzDate', () => {
  it('formats day + month + weekday like CLDR ky', () => {
    expect(formatKyrgyzDate(d, { weekday: 'long', day: 'numeric', month: 'long' })).toBe('10-декабрь, бейшемби');
  });
  it('short weekday and day number (date chips)', () => {
    expect(formatKyrgyzDate(d, { weekday: 'short' })).toBe('бейш.');
    expect(formatKyrgyzDate(d, { day: 'numeric' })).toBe('10');
  });
  it('includes year and time in the business time zone', () => {
    expect(formatKyrgyzDate(d, { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })).toBe(
      '2026-ж. 10-декабрь 15:30',
    );
  });
  it('respects the time zone across midnight', () => {
    const late = new Date(Date.UTC(2026, 11, 10, 19, 0)); // 01:00 on the 11th in Bishkek
    expect(formatKyrgyzDate(late, { day: 'numeric', month: 'long' })).toBe('11-декабрь');
  });
  it('numeric default', () => {
    expect(formatKyrgyzDate(d)).toBe('10.12.2026');
  });
});
