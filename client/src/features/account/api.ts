import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AppointmentDTO,
  AuthUserDTO,
  BarberDTO,
  CreateAppointmentResponse,
  MyReviewDTO,
  NotificationDTO,
  Paginated,
} from '@noir/shared';
import type { CreateAppointmentInput, ProfileUpdateInput, ReviewInput } from '@noir/shared/schemas';
import { useSession } from '@/features/auth/session';
import { catalogKeys } from '@/features/catalog/api';
import { apiFetch } from '@/services/http';

/** Customer area hooks (Phases 6–7). Keys start with "me" so signing out clears them. */
export const meKeys = {
  all: ['me'] as const,
  appointments: (scope: 'upcoming' | 'history', page: number) => ['me', 'appointments', scope, page] as const,
  appointment: (id: string) => ['me', 'appointment', id] as const,
  reviews: () => ['me', 'reviews'] as const,
  favorites: () => ['me', 'favorites'] as const,
  notifications: () => ['me', 'notifications'] as const,
};

export const useMyAppointments = (scope: 'upcoming' | 'history', page = 1, limit = 10) => {
  const { status } = useSession();
  return useQuery({
    queryKey: meKeys.appointments(scope, page),
    queryFn: ({ signal }) => apiFetch<Paginated<AppointmentDTO>>('/me/appointments', { signal, query: { scope, page, limit } }),
    enabled: status === 'authenticated',
  });
};

export const useMyAppointment = (id: string) =>
  useQuery({
    queryKey: meKeys.appointment(id),
    queryFn: ({ signal }) => apiFetch<AppointmentDTO>(`/me/appointments/${encodeURIComponent(id)}`, { signal }),
  });

export function useBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateAppointmentInput) => apiFetch<CreateAppointmentResponse>('/appointments', { method: 'POST', body }),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: meKeys.all });
      void qc.invalidateQueries({ queryKey: [...catalogKeys.all, 'slots'] });
    },
  });
}

export function useCancelAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<AppointmentDTO>(`/me/appointments/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
    onSuccess: (a) => {
      qc.setQueryData(meKeys.appointment(a.id), a);
      void qc.invalidateQueries({ queryKey: meKeys.all });
      void qc.invalidateQueries({ queryKey: [...catalogKeys.all, 'slots'] });
    },
  });
}

export function useSubmitReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ReviewInput }) =>
      apiFetch<MyReviewDTO>(`/me/appointments/${encodeURIComponent(id)}/review`, { method: 'POST', body }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: meKeys.all }),
  });
}

export const useMyReviews = () =>
  useQuery({ queryKey: meKeys.reviews(), queryFn: ({ signal }) => apiFetch<MyReviewDTO[]>('/me/reviews', { signal }) });

export const useFavorites = () => {
  const { status, user } = useSession();
  return useQuery({
    queryKey: meKeys.favorites(),
    queryFn: ({ signal }) => apiFetch<BarberDTO[]>('/me/favorites', { signal }),
    enabled: status === 'authenticated' && user?.role === 'customer',
  });
};

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ barberId, favorite }: { barberId: string; favorite: boolean }) =>
      apiFetch<void>(`/me/favorites/${encodeURIComponent(barberId)}`, { method: favorite ? 'PUT' : 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: meKeys.favorites() }),
  });
}

export function useUpdateProfile() {
  const { refresh } = useSession();
  return useMutation({
    mutationFn: (body: ProfileUpdateInput) => apiFetch<AuthUserDTO>('/me', { method: 'PATCH', body }),
    onSuccess: () => refresh(),
  });
}

export const useNotifications = (enabled: boolean) =>
  useQuery({
    queryKey: meKeys.notifications(),
    queryFn: ({ signal }) => apiFetch<NotificationDTO[]>('/me/notifications', { signal }),
    enabled,
    refetchInterval: 60_000,
  });

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<void>('/me/notifications/read', { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: meKeys.notifications() }),
  });
}
