import type { AppointmentStatus, Role } from './business';

/**
 * Appointment status machine (docs/PHASE-1-PLAN.md §4.4), shared by the server (enforcement)
 * and the dashboards (which buttons to show).
 *
 *   pending ──confirm──▶ confirmed ──complete──▶ completed
 *      │                    │ └────no_show─────▶ no_show
 *      └──cancel──▶ cancelled ◀──cancel──┘
 */
export const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'no_show', 'cancelled'],
  completed: [],
  cancelled: [],
  no_show: [],
};

/** Statuses that occupy the barber's time (slot locks held). */
export const ACTIVE_STATUSES: AppointmentStatus[] = ['pending', 'confirmed'];

export interface TransitionContext {
  role: Role;
  /** Appointment start, and the server's clock. */
  start: Date;
  now: Date;
  cancellationWindowHours: number;
}

export type TransitionError = 'INVALID_TRANSITION' | 'NOT_STARTED' | 'CANCELLATION_WINDOW' | 'FORBIDDEN';

/** Whether `role` may move an appointment from `from` to `to` right now; null when allowed. */
export function checkTransition(from: AppointmentStatus, to: AppointmentStatus, ctx: TransitionContext): TransitionError | null {
  if (!TRANSITIONS[from].includes(to)) return 'INVALID_TRANSITION';
  if (ctx.role === 'customer') {
    if (to !== 'cancelled') return 'FORBIDDEN';
    if (ctx.start.getTime() - ctx.now.getTime() < ctx.cancellationWindowHours * 3_600_000) return 'CANCELLATION_WINDOW';
    return null;
  }
  if ((to === 'completed' || to === 'no_show') && ctx.now < ctx.start) return 'NOT_STARTED';
  return null;
}

/** Statuses a role may choose next (for buttons). */
export function nextStatuses(from: AppointmentStatus, ctx: TransitionContext): AppointmentStatus[] {
  return TRANSITIONS[from].filter((to) => checkTransition(from, to, ctx) === null);
}

/** Size of a slot-lock cell; two overlapping bookings always share at least one cell. */
export const SLOT_CELL_MS = 5 * 60_000;

/** Ids of the lock cells covering [start, end). */
export function lockCells(barberId: string, start: Date, end: Date): string[] {
  const first = Math.floor(start.getTime() / SLOT_CELL_MS);
  const last = Math.ceil(end.getTime() / SLOT_CELL_MS);
  const out: string[] = [];
  for (let c = first; c < last; c++) out.push(`${barberId}_${c}`);
  return out;
}
