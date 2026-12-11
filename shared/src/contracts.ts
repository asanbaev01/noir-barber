/**
 * Public API contracts (response shapes). Types only — the server implements them in Phase 4
 * and the client consumes them now, so both sides are compiled against the same definitions.
 *
 * Conventions (docs/PHASE-1-PLAN.md §2.2):
 * - Lists: `{ data, meta: { page, limit, total, pages } }`
 * - Errors: `{ error: { code, message, details? } }`
 * - Instants are ISO-8601 UTC strings; calendar days are "YYYY-MM-DD" in the business timezone.
 * - Content written by the business (names, descriptions, bios) is stored in all three languages.
 */
import type { LocalizedText } from './locales';
import type { MediaAsset } from './media';

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export interface CategoryDTO {
  id: string;
  slug: string;
  name: LocalizedText;
  order: number;
}

/** Reference embedded in other resources. */
export interface BarberRef {
  id: string;
  slug: string;
  fullName: string;
}

export interface ServiceDTO {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  /** Price in the business currency, as configured by the admin. */
  price: number;
  currency: string;
  durationMin: number;
  category: Pick<CategoryDTO, 'id' | 'slug' | 'name'>;
  image: MediaAsset | null;
  /** Shown in the homepage "featured services" block. */
  isFeatured: boolean;
}

export interface BarberDTO extends BarberRef {
  /** Short role line, e.g. "Senior barber". */
  title: LocalizedText;
  biography: LocalizedText;
  photo: MediaAsset | null;
  experienceYears: number;
  specialties: LocalizedText[];
  /** Average of approved reviews; null until the first one is approved. Never written by clients. */
  rating: number | null;
  ratingCount: number;
  serviceIds: string[];
}

export interface ReviewDTO {
  id: string;
  rating: number;
  comment: string;
  /** Display name only, e.g. "Azamat T." — never the customer's contact details. */
  authorName: string;
  barber: BarberRef;
  serviceName: LocalizedText | null;
  createdAt: string;
}

export interface ReviewSummaryDTO {
  average: number | null;
  count: number;
  /** Count of reviews per star, index 0 = 1 star. */
  distribution: [number, number, number, number, number];
}

export interface GalleryItemDTO {
  id: string;
  image: MediaAsset;
  caption: LocalizedText | null;
  barber: BarberRef | null;
}

export interface WorkingDayDTO {
  /** 0 = Sunday … 6 = Saturday (JavaScript convention). */
  dayOfWeek: number;
  isOpen: boolean;
  /** Local wall-clock times "HH:mm" in the business timezone. */
  open: string | null;
  close: string | null;
}

export interface PublicSettingsDTO {
  businessName: string;
  address: LocalizedText;
  phone: string;
  email: string;
  currency: string;
  timezone: string;
  /** Link to the location on a map service, set by the admin. */
  mapUrl: string | null;
  socials: { instagram?: string; telegram?: string; whatsapp?: string };
  workingHours: WorkingDayDTO[];
  booking: {
    slotIntervalMin: number;
    minLeadTimeMin: number;
    maxAdvanceDays: number;
    cancellationWindowHours: number;
  };
}

export interface TimeSlotDTO {
  /** ISO UTC instants. */
  start: string;
  end: string;
  /** Local label in the business timezone, e.g. "14:30". */
  label: string;
  available: boolean;
}

export interface AvailableSlotsDTO {
  date: string;
  reason: 'day_off' | 'fully_booked' | 'outside_booking_window' | null;
  slots: TimeSlotDTO[];
}

export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'customer' | 'barber' | 'admin';
  /** Set for staff accounts linked to a barber profile. */
  barberId: string | null;
}

/**
 * Response of POST /api/auth/register. Since Phase 4 (Firebase) the session is held by the Firebase Auth SDK,
 * so no token is returned: the client signs in with signInWithEmailAndPassword right after registering.
 */
export interface AuthResponseDTO {
  user: AuthUserDTO;
}

// ---------------------------------------------------------------------------------------------
// Phase 6–10: booking, dashboards, notifications

export type AppointmentStatusValue = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

/** Snapshot of the service at booking time; history stays correct after price or name changes. */
export interface ServiceSnapshot {
  id: string;
  name: LocalizedText;
  price: number;
  currency: string;
  durationMin: number;
}

/** Contact details of the customer, visible only to the assigned barber and admins. */
export interface CustomerSnapshot {
  id: string;
  name: string;
  phone: string | null;
  email: string;
}

export interface StatusChange {
  status: AppointmentStatusValue;
  at: string;
  by: 'customer' | 'barber' | 'admin' | 'system';
}

export interface AppointmentDTO {
  id: string;
  status: AppointmentStatusValue;
  /** ISO UTC instants; localDate is the business day. */
  start: string;
  end: string;
  localDate: string;
  service: ServiceSnapshot;
  barber: BarberRef;
  /** Present for barber and admin views only. */
  customer?: CustomerSnapshot;
  notes: string | null;
  reviewed: boolean;
  cancelledBy: StatusChange['by'] | null;
  statusHistory: StatusChange[];
  createdAt: string;
}

export interface CreateAppointmentResponse {
  appointment: AppointmentDTO;
}

export interface MyReviewDTO {
  id: string;
  appointmentId: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  barber: BarberRef;
  serviceName: LocalizedText | null;
  createdAt: string;
}

export interface AdminReviewDTO extends MyReviewDTO {
  authorName: string;
}

export interface NotificationDTO {
  id: string;
  type: 'booking_created' | 'booking_confirmed' | 'booking_cancelled' | 'booking_completed' | 'reminder' | 'review_published';
  title: LocalizedText;
  body: LocalizedText;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationJobDTO {
  id: string;
  channel: 'email' | 'telegram' | 'in_app';
  type: NotificationDTO['type'];
  recipient: string;
  status: 'queued' | 'processing' | 'sent' | 'failed' | 'skipped';
  attempts: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkingHoursDTO {
  barberId: string;
  days: WorkingDayDTO[];
}

export interface BlockedTimeDTO {
  id: string;
  barberId: string;
  start: string;
  end: string;
  reason: string | null;
}

export interface CustomerSummaryDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  appointments: number;
  completed: number;
  lastVisit: string | null;
  createdAt: string | null;
  disabled: boolean;
}

export interface StaffAccountDTO {
  barberId: string;
  userId: string;
  email: string;
  /** One-time password-setup link for the barber (shown once to the admin who created the account). */
  setupLink: string | null;
}

/** Aggregates over appointments in [from, to] (business days), computed on the server. */
export interface AnalyticsDTO {
  from: string;
  to: string;
  currency: string;
  revenue: number;
  appointments: Record<AppointmentStatusValue, number>;
  total: number;
  averageTicket: number | null;
  newCustomers: number;
  byDay: Array<{ date: string; revenue: number; appointments: number }>;
  byBarber: Array<{ barber: BarberRef; revenue: number; completed: number; total: number }>;
  byService: Array<{ id: string; name: LocalizedText; revenue: number; completed: number }>;
}

export interface BarberStatsDTO {
  from: string;
  to: string;
  currency: string;
  completed: number;
  noShow: number;
  cancelled: number;
  upcoming: number;
  revenue: number;
  rating: number | null;
  ratingCount: number;
}
