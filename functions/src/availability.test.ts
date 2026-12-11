import { describe, expect, it } from 'vitest';
import { computeSlots, type AvailabilityInput } from './availability';

const TZ = 'Asia/Bishkek';
const base = (over: Partial<AvailabilityInput> = {}): AvailabilityInput => ({
  day: '2026-12-12',
  timezone: TZ,
  now: new Date('2026-12-11T04:00:00Z'), // 10:00 local, the day before
  durationMin: 60,
  slotIntervalMin: 30,
  minLeadTimeMin: 60,
  maxAdvanceDays: 30,
  barbers: [{ id: 'a', hours: { isOpen: true, open: '10:00', close: '13:00' }, busy: [] }],
  ...over,
});
const labels = (r: ReturnType<typeof computeSlots>, available = true) =>
  r.slots.filter((s) => s.available === available).map((s) => s.label);

describe('computeSlots', () => {
  it('builds slots that end before closing', () => {
    const r = computeSlots(base());
    expect(r.reason).toBeNull();
    expect(labels(r)).toEqual(['10:00', '10:30', '11:00', '11:30', '12:00']);
    expect(r.slots[0]).toMatchObject({ start: '2026-12-12T04:00:00.000Z', end: '2026-12-12T05:00:00.000Z' });
  });

  it('reports a day off', () => {
    const r = computeSlots(base({ barbers: [{ id: 'a', hours: { isOpen: false, open: null, close: null }, busy: [] }] }));
    expect(r).toEqual({ date: '2026-12-12', reason: 'day_off', slots: [] });
  });

  it('rejects days outside the booking window', () => {
    expect(computeSlots(base({ day: '2026-12-10' })).reason).toBe('outside_booking_window');
    expect(computeSlots(base({ day: '2027-01-11' })).reason).toBe('outside_booking_window');
    expect(computeSlots(base({ day: '2027-01-10' })).reason).toBeNull();
  });

  it('disables slots overlapping appointments or blocked time', () => {
    const busy = [{ start: new Date('2026-12-12T05:00:00Z'), end: new Date('2026-12-12T05:30:00Z') }]; // 11:00–11:30
    const r = computeSlots(base({ barbers: [{ id: 'a', hours: { isOpen: true, open: '10:00', close: '13:00' }, busy }] }));
    expect(labels(r)).toEqual(['10:00', '11:30', '12:00']);
    expect(labels(r, false)).toEqual(['10:30', '11:00']);
  });

  it('applies the minimum lead time on the same day', () => {
    const r = computeSlots(base({ day: '2026-12-11', now: new Date('2026-12-11T04:10:00Z') })); // 10:10 local
    expect(labels(r)).toEqual(['11:30', '12:00']);
  });

  it('reports fully booked when nothing is free', () => {
    const busy = [{ start: new Date('2026-12-12T00:00:00Z'), end: new Date('2026-12-12T12:00:00Z') }];
    const r = computeSlots(base({ barbers: [{ id: 'a', hours: { isOpen: true, open: '10:00', close: '13:00' }, busy }] }));
    expect(r.reason).toBe('fully_booked');
    expect(r.slots).toHaveLength(5);
  });

  it('merges barbers for "any": a slot is free if one barber is free', () => {
    const busyA = [{ start: new Date('2026-12-12T04:00:00Z'), end: new Date('2026-12-12T07:00:00Z') }];
    const r = computeSlots(
      base({
        barbers: [
          { id: 'a', hours: { isOpen: true, open: '10:00', close: '13:00' }, busy: busyA },
          { id: 'b', hours: { isOpen: true, open: '12:00', close: '14:00' }, busy: [] },
        ],
      }),
    );
    expect(labels(r)).toEqual(['12:00', '12:30', '13:00']);
    expect(labels(r, false)).toEqual(['10:00', '10:30', '11:00', '11:30']);
  });
});
