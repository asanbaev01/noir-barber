import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AppointmentDTO,
  AppointmentStatusValue,
  BarberStatsDTO,
  BlockedTimeDTO,
  LocalizedText,
  WorkingDayDTO,
  WorkingHoursDTO,
} from '@noir/shared';
import type { BlockedTimeInput } from '@noir/shared/schemas';
import { apiFetch } from '@/services/http';

/**
 * Schedule hooks shared by the barber dashboard and the admin. `base` is "/barber" for the barber's own
 * chair or "/admin/barbers/{id}" for any chair; the server enforces which one the caller may use.
 */
export const staffKeys = {
  all: ['staff'] as const,
  appointments: (scope: string, from: string, to: string) => ['staff', 'appointments', scope, from, to] as const,
  hours: (base: string) => ['staff', 'hours', base] as const,
  blocked: (base: string) => ['staff', 'blocked', base] as const,
  stats: (base: string, from: string, to: string) => ['staff', 'stats', base, from, to] as const,
  customers: () => ['staff', 'customers'] as const,
  profile: () => ['staff', 'profile'] as const,
};

export interface BarberProfileDTO {
  id: string;
  slug: string;
  fullName: string;
  title: LocalizedText;
  rating: number | null;
  ratingCount: number;
  isActive: boolean;
}

export interface BarberCustomerDTO {
  id: string;
  name: string;
  phone: string | null;
  visits: number;
  lastVisit: string | null;
}

export const useBarberProfile = () =>
  useQuery({ queryKey: staffKeys.profile(), queryFn: ({ signal }) => apiFetch<BarberProfileDTO>('/barber/profile', { signal }) });

export const useBarberAppointments = (from: string, to: string) =>
  useQuery({
    queryKey: staffKeys.appointments('barber', from, to),
    queryFn: ({ signal }) => apiFetch<AppointmentDTO[]>('/barber/appointments', { signal, query: { from, to } }),
    refetchInterval: 60_000,
  });

/** Status change from a staff screen; `base` is "/barber" or "/admin". */
export function useSetStatus(base: '/barber' | '/admin') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatusValue }) =>
      apiFetch<AppointmentDTO>(`${base}/appointments/${encodeURIComponent(id)}/status`, { method: 'POST', body: { status } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: staffKeys.all });
      void qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export const useWorkingHours = (base: string) =>
  useQuery({
    queryKey: staffKeys.hours(base),
    queryFn: ({ signal }) => apiFetch<WorkingHoursDTO>(`${base}/working-hours`, { signal }),
  });

export function useSaveWorkingHours(base: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (days: WorkingDayDTO[]) => apiFetch<WorkingHoursDTO>(`${base}/working-hours`, { method: 'PUT', body: { days } }),
    onSuccess: (data) => qc.setQueryData(staffKeys.hours(base), data),
  });
}

export const useBlockedTimes = (base: string) =>
  useQuery({
    queryKey: staffKeys.blocked(base),
    queryFn: ({ signal }) => apiFetch<BlockedTimeDTO[]>(`${base}/blocked-times`, { signal }),
  });

export function useAddBlockedTime(base: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BlockedTimeInput) => apiFetch<BlockedTimeDTO>(`${base}/blocked-times`, { method: 'POST', body }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: staffKeys.blocked(base) }),
  });
}

export function useDeleteBlockedTime(base: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`${base}/blocked-times/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: staffKeys.blocked(base) }),
  });
}

export const useStaffStats = (base: string, from: string, to: string) =>
  useQuery({
    queryKey: staffKeys.stats(base, from, to),
    queryFn: ({ signal }) => apiFetch<BarberStatsDTO>(`${base}/stats`, { signal, query: { from, to } }),
  });

export const useBarberCustomers = () =>
  useQuery({
    queryKey: staffKeys.customers(),
    queryFn: ({ signal }) => apiFetch<BarberCustomerDTO[]>('/barber/customers', { signal }),
  });
