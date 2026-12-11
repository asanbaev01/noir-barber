import type { AvailableSlotsDTO, TimeSlotDTO } from '@noir/shared';
import { addDays, localDay, localTimeLabel, zonedToUtc } from './time';

export interface Interval {
  start: Date;
  end: Date;
}

export interface BarberDay {
  id: string;
  hours: { isOpen: boolean; open: string | null; close: string | null };
  /** Blocked time and active (pending/confirmed) appointments that touch this day. */
  busy: Interval[];
}

export interface AvailabilityInput {
  day: string;
  timezone: string;
  now: Date;
  durationMin: number;
  slotIntervalMin: number;
  minLeadTimeMin: number;
  maxAdvanceDays: number;
  barbers: BarberDay[];
}

const MINUTE = 60_000;
const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/**
 * Availability rules from docs/PHASE-1-PLAN.md §4.2. Pure function: the route loads the data, this decides.
 * Unavailable slots are returned with available=false (the UI shows them disabled, not hidden).
 * For "any barber" a slot is available when at least one eligible barber is free.
 */
export function computeSlots(input: AvailabilityInput): AvailableSlotsDTO {
  const today = localDay(input.now, input.timezone);
  if (input.day < today || input.day > addDays(today, input.maxAdvanceDays)) {
    return { date: input.day, reason: 'outside_booking_window', slots: [] };
  }

  const open = input.barbers.filter((b) => b.hours.isOpen && b.hours.open && b.hours.close);
  if (open.length === 0) return { date: input.day, reason: 'day_off', slots: [] };

  const earliest = new Date(input.now.getTime() + input.minLeadTimeMin * MINUTE);
  const bySlot = new Map<number, TimeSlotDTO>();

  for (const barber of open) {
    const opening = zonedToUtc(input.day, barber.hours.open!, input.timezone);
    const closing = zonedToUtc(input.day, barber.hours.close!, input.timezone);
    for (let t = opening.getTime(); t + input.durationMin * MINUTE <= closing.getTime(); t += input.slotIntervalMin * MINUTE) {
      const slot: Interval = { start: new Date(t), end: new Date(t + input.durationMin * MINUTE) };
      const free = slot.start >= earliest && !barber.busy.some((b) => overlaps(slot, b));
      const existing = bySlot.get(t);
      if (existing) {
        existing.available ||= free;
      } else {
        bySlot.set(t, {
          start: slot.start.toISOString(),
          end: slot.end.toISOString(),
          label: localTimeLabel(slot.start, input.timezone),
          available: free,
        });
      }
    }
  }

  const slots = [...bySlot.entries()].sort(([a], [b]) => a - b).map(([, s]) => s);
  const reason = slots.some((s) => s.available) ? null : 'fully_booked';
  return { date: input.day, reason, slots };
}
