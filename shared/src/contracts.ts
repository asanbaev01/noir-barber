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
}

export interface AuthResponseDTO {
  user: AuthUserDTO;
  /** Short-lived JWT, kept in memory only. The refresh token travels as an httpOnly cookie. */
  accessToken: string;
}
