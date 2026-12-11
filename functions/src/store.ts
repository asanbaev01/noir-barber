import type { DocumentSnapshot, Timestamp } from 'firebase-admin/firestore';
import type {
  BarberDTO,
  BarberRef,
  CategoryDTO,
  GalleryItemDTO,
  LocalizedText,
  MediaAsset,
  PublicSettingsDTO,
  ReviewDTO,
  ServiceDTO,
} from '@noir/shared';
import type { MediaInput } from '@noir/shared/schemas';
import { storageUrl } from './firebase';

/**
 * Firestore document shapes (docs/FIREBASE-ARCHITECTURE.md) and their mapping to the public DTOs of
 * shared/src/contracts.ts. Mappers decide what leaves the server: internal fields (isActive, userId,
 * customerId, timestamps used for audit) are never copied into public responses unless the DTO has them.
 */
export const COLLECTIONS = {
  categories: 'categories',
  services: 'services',
  barbers: 'barbers',
  workingHours: 'workingHours',
  blockedTimes: 'blockedTimes',
  appointments: 'appointments',
  reviews: 'reviews',
  gallery: 'gallery',
  settings: 'settings',
  slugs: 'slugs',
  auditLog: 'auditLog',
} as const;

export const SETTINGS_PUBLIC_DOC = `${COLLECTIONS.settings}/public`;

/** Stored media: a Firebase asset keeps only its path; the URL is built per environment when read. */
export type StoredMedia = MediaInput;

export interface CategoryDoc {
  slug: string;
  name: LocalizedText;
  order: number;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ServiceDoc {
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  price: number;
  currency: string;
  durationMin: number;
  categoryId: string;
  image: StoredMedia | null;
  isFeatured: boolean;
  isActive: boolean;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface BarberDoc {
  slug: string;
  fullName: string;
  title: LocalizedText;
  biography: LocalizedText;
  photo: StoredMedia | null;
  experienceYears: number;
  specialties: LocalizedText[];
  serviceIds: string[];
  /** Written only by the server from approved reviews (Phase 7/9). */
  rating: number | null;
  ratingCount: number;
  /** Linked staff account (Phase 5/9). */
  userId: string | null;
  isActive: boolean;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WorkingHoursDoc {
  isOpen: boolean;
  open: string | null;
  close: string | null;
}

export interface ReviewDoc {
  rating: number;
  comment: string;
  authorName: string;
  customerId: string;
  barberId: string;
  barber: BarberRef;
  serviceName: LocalizedText | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
}

export interface GalleryDoc {
  image: StoredMedia;
  caption: LocalizedText | null;
  barberId: string | null;
  isPublished: boolean;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type SettingsDoc = PublicSettingsDTO & { updatedAt?: Timestamp };

export function toMedia(stored: StoredMedia): MediaAsset {
  return stored.provider === 'firebase' ? { ...stored, url: storageUrl(stored.path) } : stored;
}

const data = <T>(doc: DocumentSnapshot) => doc.data() as T;

export function toCategory(doc: DocumentSnapshot): CategoryDTO {
  const c = data<CategoryDoc>(doc);
  return { id: doc.id, slug: c.slug, name: c.name, order: c.order };
}

export function toService(doc: DocumentSnapshot, categories: Map<string, CategoryDTO>): ServiceDTO {
  const s = data<ServiceDoc>(doc);
  const category = categories.get(s.categoryId);
  return {
    id: doc.id,
    slug: s.slug,
    name: s.name,
    description: s.description,
    price: s.price,
    currency: s.currency,
    durationMin: s.durationMin,
    category: category
      ? { id: category.id, slug: category.slug, name: category.name }
      : { id: s.categoryId, slug: '', name: { ky: '', ru: '', en: '' } },
    image: s.image ? toMedia(s.image) : null,
    isFeatured: s.isFeatured,
  };
}

export function toBarberRef(doc: DocumentSnapshot): BarberRef {
  const b = data<BarberDoc>(doc);
  return { id: doc.id, slug: b.slug, fullName: b.fullName };
}

export function toBarber(doc: DocumentSnapshot): BarberDTO {
  const b = data<BarberDoc>(doc);
  return {
    id: doc.id,
    slug: b.slug,
    fullName: b.fullName,
    title: b.title,
    biography: b.biography,
    photo: b.photo ? toMedia(b.photo) : null,
    experienceYears: b.experienceYears,
    specialties: b.specialties,
    rating: b.rating,
    ratingCount: b.ratingCount,
    serviceIds: b.serviceIds,
  };
}

export function toReview(doc: DocumentSnapshot): ReviewDTO {
  const r = data<ReviewDoc>(doc);
  return {
    id: doc.id,
    rating: r.rating,
    comment: r.comment,
    authorName: r.authorName,
    barber: r.barber,
    serviceName: r.serviceName,
    createdAt: r.createdAt.toDate().toISOString(),
  };
}

export function toGalleryItem(doc: DocumentSnapshot, barbers: Map<string, BarberRef>): GalleryItemDTO {
  const g = data<GalleryDoc>(doc);
  return {
    id: doc.id,
    image: toMedia(g.image),
    caption: g.caption,
    barber: g.barberId ? (barbers.get(g.barberId) ?? null) : null,
  };
}

export function toSettings(doc: DocumentSnapshot): PublicSettingsDTO {
  const { updatedAt: _u, isDemo: _d, ...settings } = data<SettingsDoc & { isDemo?: boolean }>(doc);
  return settings;
}

/** Admin responses: the stored document with its id and ISO timestamps. */
export function toAdmin(doc: DocumentSnapshot): Record<string, unknown> {
  const out: Record<string, unknown> = { id: doc.id };
  for (const [key, value] of Object.entries(doc.data() ?? {})) {
    if ((key === 'image' || key === 'photo') && value) out[key] = toMedia(value as StoredMedia);
    else out[key] = value && typeof value === 'object' && 'toDate' in value ? (value as Timestamp).toDate().toISOString() : value;
  }
  return out;
}
