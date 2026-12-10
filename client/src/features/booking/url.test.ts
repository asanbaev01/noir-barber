import { describe, expect, it } from 'vitest';
import { ANY_BARBER, bookingHref, choose, currentStep, readSelection, toSearch } from './url';

describe('booking URL state', () => {
  it('reads a valid selection', () => {
    const s = readSelection(new URLSearchParams('service=classic-cut&barber=any&date=2026-12-12&time=2026-12-12T05:00:00.000Z'));
    expect(s).toEqual({ service: 'classic-cut', barber: ANY_BARBER, date: '2026-12-12', time: '2026-12-12T05:00:00.000Z' });
  });

  it('drops malformed or hostile values instead of trusting them', () => {
    const s = readSelection(new URLSearchParams('service=<script>&barber=A B&date=2026-02-31&time=tomorrow&price=1'));
    expect(s).toEqual({ service: undefined, barber: undefined, date: undefined, time: undefined });
  });

  it('never stores prices or other server-owned values in the link', () => {
    expect(toSearch({ service: 'a', barber: 'b', date: '2026-12-12' })).toBe('?service=a&barber=b&date=2026-12-12');
    expect(bookingHref()).toBe('/book');
    expect(bookingHref({ service: 'beard' })).toBe('/book?service=beard');
  });

  it('derives the current step from what is missing', () => {
    expect(currentStep({})).toBe('service');
    expect(currentStep({ service: 'a' })).toBe('barber');
    expect(currentStep({ service: 'a', barber: 'any', date: '2026-12-12' })).toBe('date');
    expect(currentStep({ service: 'a', barber: 'any', date: '2026-12-12', time: '2026-12-12T05:00Z' })).toBe('confirm');
  });

  it('changing an earlier choice resets the later ones', () => {
    const full = { service: 'a', barber: 'b', date: '2026-12-12', time: '2026-12-12T05:00Z' };
    expect(choose(full, { service: 'c' })).toEqual({ service: 'c' });
    expect(choose(full, { barber: 'any' })).toEqual({ service: 'a', barber: 'any' });
    expect(choose(full, { date: '2026-12-13' })).toEqual({ service: 'a', barber: 'b', date: '2026-12-13' });
    expect(choose(full, { time: '2026-12-12T06:00Z' })).toEqual({ ...full, time: '2026-12-12T06:00Z' });
    expect(choose(full, { service: 'a' })).toEqual(full);
  });
});
