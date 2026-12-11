import { describe, expect, it } from 'vitest';
import { checkTransition, lockCells, nextStatuses } from './booking';

const now = new Date('2026-12-11T10:00:00Z');
const ctx = (role: 'customer' | 'barber' | 'admin', startOffsetH: number) => ({
  role,
  now,
  start: new Date(now.getTime() + startOffsetH * 3_600_000),
  cancellationWindowHours: 3,
});

describe('status machine', () => {
  it('allows only defined transitions', () => {
    expect(checkTransition('pending', 'confirmed', ctx('barber', 5))).toBeNull();
    expect(checkTransition('pending', 'completed', ctx('admin', -1))).toBe('INVALID_TRANSITION');
    expect(checkTransition('completed', 'cancelled', ctx('admin', -1))).toBe('INVALID_TRANSITION');
    expect(checkTransition('cancelled', 'confirmed', ctx('admin', 5))).toBe('INVALID_TRANSITION');
  });

  it('lets customers only cancel, and only outside the cancellation window', () => {
    expect(checkTransition('pending', 'cancelled', ctx('customer', 5))).toBeNull();
    expect(checkTransition('confirmed', 'cancelled', ctx('customer', 2))).toBe('CANCELLATION_WINDOW');
    expect(checkTransition('pending', 'confirmed', ctx('customer', 5))).toBe('FORBIDDEN');
  });

  it('completes or marks no-show only after the start', () => {
    expect(checkTransition('confirmed', 'completed', ctx('barber', 1))).toBe('NOT_STARTED');
    expect(checkTransition('confirmed', 'completed', ctx('barber', -1))).toBeNull();
    expect(checkTransition('confirmed', 'no_show', ctx('admin', -0.5))).toBeNull();
  });

  it('lists next statuses per role', () => {
    expect(nextStatuses('confirmed', ctx('barber', 2))).toEqual(['cancelled']);
    expect(nextStatuses('confirmed', ctx('barber', -1))).toEqual(['completed', 'no_show', 'cancelled']);
    expect(nextStatuses('pending', ctx('customer', 1))).toEqual([]);
  });
});

describe('lockCells', () => {
  it('covers every 5-minute cell of the interval', () => {
    const start = new Date('2026-12-11T10:00:00Z');
    const cells = lockCells('b', start, new Date(start.getTime() + 45 * 60_000));
    expect(cells).toHaveLength(9);
  });

  it('overlapping intervals share a cell, adjacent ones do not', () => {
    const t = (m: number) => new Date(Date.UTC(2026, 11, 11, 10, m));
    const a = new Set(lockCells('b', t(0), t(60)));
    expect(lockCells('b', t(55), t(85)).some((c) => a.has(c))).toBe(true);
    expect(lockCells('b', t(60), t(90)).some((c) => a.has(c))).toBe(false);
    expect(lockCells('other', t(0), t(60)).some((c) => a.has(c))).toBe(false);
  });
});
