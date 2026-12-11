import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminReviewDTO,
  AnalyticsDTO,
  AppointmentDTO,
  AppointmentStatusValue,
  CustomerSummaryDTO,
  NotificationJobDTO,
  Paginated,
  StaffAccountDTO,
} from '@noir/shared';
import { catalogKeys } from '@/features/catalog/api';
import { apiFetch } from '@/services/http';

/** Admin hooks (Phase 9). Every request is checked server-side for the admin role. */
export type AdminResource = 'categories' | 'services' | 'barbers' | 'gallery';

export const adminKeys = {
  all: ['admin'] as const,
  list: (resource: AdminResource) => ['admin', resource] as const,
  settings: () => ['admin', 'settings'] as const,
  privateSettings: () => ['admin', 'settings-private'] as const,
  appointments: (p: Record<string, string | undefined>) => ['admin', 'appointments', p] as const,
  customers: (p: { page: number; search: string }) => ['admin', 'customers', p] as const,
  reviews: (status: string, page: number) => ['admin', 'reviews', status, page] as const,
  notifications: (status: string | undefined, page: number) => ['admin', 'notifications', status ?? 'all', page] as const,
  analytics: (from: string, to: string) => ['admin', 'analytics', from, to] as const,
};

/** Records as stored (with id and ISO timestamps); the forms know their own shape. */
export type AdminRecord = Record<string, unknown> & { id: string };

export const useAdminList = (resource: AdminResource) =>
  useQuery({
    queryKey: adminKeys.list(resource),
    queryFn: ({ signal }) => apiFetch<Paginated<AdminRecord>>(`/admin/${resource}`, { signal, query: { limit: 200 } }),
  });

export function useAdminSave(resource: AdminResource) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: unknown }) =>
      apiFetch<AdminRecord>(id ? `/admin/${resource}/${encodeURIComponent(id)}` : `/admin/${resource}`, {
        method: id ? 'PUT' : 'POST',
        body,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.list(resource) });
      // The public site reads the same data.
      void qc.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export function useAdminDelete(resource: AdminResource) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/admin/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.list(resource) });
      void qc.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export const useAdminSettings = () =>
  useQuery({
    queryKey: adminKeys.settings(),
    queryFn: ({ signal }) => apiFetch<AdminRecord>('/admin/settings', { signal }),
    retry: false,
  });

export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => apiFetch<AdminRecord>('/admin/settings', { method: 'PUT', body }),
    onSuccess: (data) => {
      qc.setQueryData(adminKeys.settings(), data);
      void qc.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export const usePrivateSettings = () =>
  useQuery({
    queryKey: adminKeys.privateSettings(),
    queryFn: ({ signal }) => apiFetch<{ telegramChatIds: string[] }>('/admin/settings/private', { signal }),
  });

export function useSavePrivateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { telegramChatIds: string[] }) =>
      apiFetch<{ telegramChatIds: string[] }>('/admin/settings/private', { method: 'PUT', body }),
    onSuccess: (data) => qc.setQueryData(adminKeys.privateSettings(), data),
  });
}

export const useAdminAppointments = (p: { from: string; to: string; barberId?: string; status?: AppointmentStatusValue }) =>
  useQuery({
    queryKey: adminKeys.appointments(p),
    queryFn: ({ signal }) => apiFetch<AppointmentDTO[]>('/admin/appointments', { signal, query: p }),
    refetchInterval: 60_000,
  });

export const useCustomers = (page: number, search: string) =>
  useQuery({
    queryKey: adminKeys.customers({ page, search }),
    queryFn: ({ signal }) =>
      apiFetch<Paginated<CustomerSummaryDTO>>('/admin/customers', {
        signal,
        query: { page, limit: 25, search: search || undefined },
      }),
  });

export function useSetCustomerDisabled() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, disabled }: { id: string; disabled: boolean }) =>
      apiFetch<void>(`/admin/customers/${encodeURIComponent(id)}/disabled`, { method: 'POST', body: { disabled } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'customers'] }),
  });
}

export function useCreateStaffAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ barberId, email }: { barberId: string; email: string }) =>
      apiFetch<StaffAccountDTO>(`/admin/barbers/${encodeURIComponent(barberId)}/account`, { method: 'POST', body: { email } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: adminKeys.list('barbers') }),
  });
}

export const useAdminReviews = (status: 'pending' | 'approved' | 'rejected', page: number) =>
  useQuery({
    queryKey: adminKeys.reviews(status, page),
    queryFn: ({ signal }) => apiFetch<Paginated<AdminReviewDTO>>('/admin/reviews', { signal, query: { status, page } }),
  });

export function useModerateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      apiFetch<AdminReviewDTO>(`/admin/reviews/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'reviews'] });
      void qc.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export interface NotificationLog extends Paginated<NotificationJobDTO> {
  channels: { email: boolean; telegram: boolean; in_app: boolean };
}

export const useNotificationLog = (status: NotificationJobDTO['status'] | undefined, page: number) =>
  useQuery({
    queryKey: adminKeys.notifications(status, page),
    queryFn: ({ signal }) => apiFetch<NotificationLog>('/admin/notifications', { signal, query: { status, page } }),
  });

export function useRetryNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/admin/notifications/${encodeURIComponent(id)}/retry`, { method: 'POST' }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['admin', 'notifications'] }),
  });
}

export function useRunTick() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<{ reminders: number; retried: number }>('/admin/notifications/tick', { method: 'POST' }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['admin', 'notifications'] }),
  });
}

export const useAnalytics = (from: string, to: string) =>
  useQuery({
    queryKey: adminKeys.analytics(from, to),
    queryFn: ({ signal }) => apiFetch<AnalyticsDTO>('/admin/analytics', { signal, query: { from, to } }),
  });
