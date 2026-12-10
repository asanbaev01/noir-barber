/** Initial business defaults. Runtime values come from the Settings document (Phase 4). */
export const DEFAULT_CURRENCY = 'KGS';
export const DEFAULT_TIMEZONE = 'Asia/Bishkek';

/** Fixed reservation cell size used by the atomic slot-lock strategy (see docs/PHASE-1-PLAN.md §4.3). */
export const SLOT_CELL_MINUTES = 5;

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const ROLES = ['customer', 'barber', 'admin'] as const;
export type Role = (typeof ROLES)[number];
