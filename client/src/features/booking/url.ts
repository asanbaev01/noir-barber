import { paths } from '@/app/paths';
import { isDay } from '@/utils/businessDate';

/**
 * Booking progress lives in the URL (docs/PHASE-1-PLAN.md §4.5), so refresh, back and shared links keep the
 * selection. Only identifiers are stored — prices, durations and availability are always re-read from the API.
 */
export interface BookingSelection {
  service?: string;
  /** Barber slug, or "any" for the first available barber. */
  barber?: string;
  date?: string;
  /** Selected slot start (ISO UTC instant, as returned by the slots endpoint). */
  time?: string;
}

export const ANY_BARBER = 'any';

const SLUG = /^[a-z0-9-]{1,80}$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?Z$/;

/** Reads and sanitises the selection; anything malformed is dropped rather than trusted. */
export function readSelection(params: URLSearchParams): BookingSelection {
  const service = params.get('service') ?? undefined;
  const barber = params.get('barber') ?? undefined;
  const date = params.get('date') ?? undefined;
  const time = params.get('time') ?? undefined;
  return {
    service: service && SLUG.test(service) ? service : undefined,
    barber: barber && SLUG.test(barber) ? barber : undefined,
    date: isDay(date) ? date : undefined,
    time: time && ISO_INSTANT.test(time) ? time : undefined,
  };
}

export function toSearch(selection: BookingSelection): string {
  const params = new URLSearchParams();
  for (const key of ['service', 'barber', 'date', 'time'] as const) {
    const value = selection[key];
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function bookingHref(selection: BookingSelection = {}): string {
  return `${paths.book}${toSearch(selection)}`;
}

export type BookingStep = 'service' | 'barber' | 'date' | 'confirm';
export const BOOKING_STEPS: BookingStep[] = ['service', 'barber', 'date', 'confirm'];

/** The first step whose choice is still missing. Date and time are chosen together on one step. */
export function currentStep(selection: BookingSelection): BookingStep {
  if (!selection.service) return 'service';
  if (!selection.barber) return 'barber';
  if (!selection.date || !selection.time) return 'date';
  return 'confirm';
}

/** Changing an earlier choice invalidates everything after it. */
export function choose(selection: BookingSelection, patch: BookingSelection): BookingSelection {
  if (patch.service !== undefined && patch.service !== selection.service) return { service: patch.service };
  if (patch.barber !== undefined && patch.barber !== selection.barber)
    return { service: selection.service, barber: patch.barber };
  if (patch.date !== undefined && patch.date !== selection.date)
    return { service: selection.service, barber: selection.barber, date: patch.date };
  return { ...selection, ...patch };
}
