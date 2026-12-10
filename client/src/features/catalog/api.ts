import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import type {
  AvailableSlotsDTO,
  BarberDTO,
  CategoryDTO,
  GalleryItemDTO,
  Paginated,
  PublicSettingsDTO,
  ReviewDTO,
  ReviewSummaryDTO,
  ServiceDTO,
} from '@noir/shared';
import { apiFetch } from '@/services/http';

/**
 * Typed read hooks for the public website. They call the real API endpoints planned for Phase 4
 * (docs/PHASE-1-PLAN.md §2.2). Nothing here returns sample data: until the API exists, every query
 * ends in an error state that the UI renders honestly.
 */

export interface ListParams {
  page?: number;
  limit?: number;
}

export interface ServiceListParams extends ListParams {
  category?: string;
  featured?: boolean;
}

export interface ReviewListParams extends ListParams {
  barber?: string;
}

export const catalogKeys = {
  all: ['catalog'] as const,
  categories: () => [...catalogKeys.all, 'categories'] as const,
  services: (p: ServiceListParams = {}) => [...catalogKeys.all, 'services', p] as const,
  barbers: (p: ListParams = {}) => [...catalogKeys.all, 'barbers', p] as const,
  barber: (slug: string) => [...catalogKeys.all, 'barber', slug] as const,
  gallery: (p: ListParams & { barber?: string } = {}) => [...catalogKeys.all, 'gallery', p] as const,
  reviews: (p: ReviewListParams = {}) => [...catalogKeys.all, 'reviews', p] as const,
  reviewSummary: (barber?: string) => [...catalogKeys.all, 'review-summary', barber ?? 'all'] as const,
  settings: () => [...catalogKeys.all, 'settings'] as const,
  slots: (p: { barberId: string; serviceId: string; date: string }) => [...catalogKeys.all, 'slots', p] as const,
};

export const categoriesQuery = () =>
  queryOptions({
    queryKey: catalogKeys.categories(),
    queryFn: ({ signal }) => apiFetch<CategoryDTO[]>('/categories', { signal }),
  });

export const servicesQuery = (params: ServiceListParams = {}) =>
  queryOptions({
    queryKey: catalogKeys.services(params),
    queryFn: ({ signal }) => apiFetch<Paginated<ServiceDTO>>('/services', { signal, query: { limit: 100, ...params } }),
  });

export const barbersQuery = (params: ListParams = {}) =>
  queryOptions({
    queryKey: catalogKeys.barbers(params),
    queryFn: ({ signal }) => apiFetch<Paginated<BarberDTO>>('/barbers', { signal, query: { limit: 50, ...params } }),
  });

export const barberQuery = (slug: string) =>
  queryOptions({
    queryKey: catalogKeys.barber(slug),
    queryFn: ({ signal }) => apiFetch<BarberDTO>(`/barbers/${encodeURIComponent(slug)}`, { signal }),
  });

export const galleryQuery = (params: ListParams & { barber?: string } = {}) =>
  queryOptions({
    queryKey: catalogKeys.gallery(params),
    queryFn: ({ signal }) => apiFetch<Paginated<GalleryItemDTO>>('/gallery', { signal, query: { limit: 60, ...params } }),
  });

export const reviewsQuery = (params: ReviewListParams = {}) =>
  queryOptions({
    queryKey: catalogKeys.reviews(params),
    // The public endpoint only ever returns approved reviews.
    queryFn: ({ signal }) => apiFetch<Paginated<ReviewDTO>>('/reviews', { signal, query: { limit: 12, ...params } }),
    placeholderData: keepPreviousData,
  });

export const reviewSummaryQuery = (barber?: string) =>
  queryOptions({
    queryKey: catalogKeys.reviewSummary(barber),
    queryFn: ({ signal }) => apiFetch<ReviewSummaryDTO>('/reviews/summary', { signal, query: { barber } }),
  });

export const settingsQuery = () =>
  queryOptions({
    queryKey: catalogKeys.settings(),
    queryFn: ({ signal }) => apiFetch<PublicSettingsDTO>('/settings/public', { signal }),
    staleTime: 10 * 60_000,
  });

export const slotsQuery = (p: { barberId: string; serviceId: string; date: string }) =>
  queryOptions({
    queryKey: catalogKeys.slots(p),
    queryFn: ({ signal }) => apiFetch<AvailableSlotsDTO>('/appointments/available-slots', { signal, query: p }),
    // Availability changes quickly; always refetch when the user comes back to a day.
    staleTime: 15_000,
  });

export const useCategories = () => useQuery(categoriesQuery());
export const useServices = (p?: ServiceListParams) => useQuery(servicesQuery(p));
export const useBarbers = (p?: ListParams) => useQuery(barbersQuery(p));
export const useBarber = (slug: string) => useQuery(barberQuery(slug));
export const useGallery = (p?: ListParams & { barber?: string }) => useQuery(galleryQuery(p));
export const useReviews = (p?: ReviewListParams) => useQuery(reviewsQuery(p));
export const useReviewSummary = (barber?: string) => useQuery(reviewSummaryQuery(barber));
export const useSettings = () => useQuery(settingsQuery());
