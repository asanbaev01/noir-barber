import { useState } from 'react';
import { Ban, CalendarClock, Trash2 } from 'lucide-react';
import { nextStatuses, type AppointmentDTO, type AppointmentStatusValue, type Role, type WorkingDayDTO } from '@noir/shared';
import { QueryState } from '@/components/data/QueryState';
import { Button } from '@/components/ui/Button';
import { StatTile } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { Switch } from '@/components/ui/Toggle';
import { useBusinessTime } from '@/features/appointments/AppointmentCard';
import { useSettings } from '@/features/catalog/api';
import { Panel } from '@/features/dashboard/ui';
import { useI18n } from '@/i18n';
import { ApiError } from '@/services/http';
import { addDays, todayIn, WEEK_MONDAY_FIRST, zonedToUtc } from '@/utils/businessDate';
import {
  useAddBlockedTime,
  useBlockedTimes,
  useDeleteBlockedTime,
  useSaveWorkingHours,
  useSetStatus,
  useStaffStats,
  useWorkingHours,
} from './api';

const STATUS_ACTION: Partial<Record<AppointmentStatusValue, 'confirm' | 'complete' | 'noShow' | 'cancel'>> = {
  confirmed: 'confirm',
  completed: 'complete',
  no_show: 'noShow',
  cancelled: 'cancel',
};

/** Buttons for the transitions the shared status machine allows right now (the server re-checks). */
export function StatusActions({
  appointment: a,
  role,
  base,
}: {
  appointment: AppointmentDTO;
  role: Role;
  base: '/barber' | '/admin';
}) {
  const { t } = useI18n();
  const toast = useToast();
  const settings = useSettings();
  const setStatus = useSetStatus(base);
  const [cancelling, setCancelling] = useState(false);
  const allowed = nextStatuses(a.status, {
    role,
    start: new Date(a.start),
    now: new Date(),
    cancellationWindowHours: settings.data?.booking.cancellationWindowHours ?? 0,
  });
  if (!allowed.length) return null;
  const run = (status: AppointmentStatusValue) =>
    setStatus.mutate(
      { id: a.id, status },
      {
        onSuccess: () => {
          setCancelling(false);
          toast.success(t(`status.${status}`));
        },
        onError: (err) => {
          setCancelling(false);
          toast.error(
            err instanceof ApiError && err.code === 'NOT_STARTED' ? t('staff.errors.notStarted') : t('auth.errors.generic'),
          );
        },
      },
    );
  const busy = (s: AppointmentStatusValue) => setStatus.isPending && setStatus.variables?.status === s;
  return (
    <>
      {allowed.map((s) =>
        STATUS_ACTION[s] ? (
          <Button
            key={s}
            size="sm"
            variant={s === 'cancelled' || s === 'no_show' ? 'ghost' : s === 'completed' ? 'primary' : 'secondary'}
            loading={busy(s)}
            disabled={setStatus.isPending}
            onClick={() => (s === 'cancelled' ? setCancelling(true) : run(s))}
          >
            {t(`staff.actions.${STATUS_ACTION[s]!}`)}
          </Button>
        ) : null,
      )}
      <ConfirmDialog
        open={cancelling}
        onClose={() => setCancelling(false)}
        destructive
        title={t('account.cancel.title')}
        description={t('staff.cancelText')}
        confirmLabel={t('staff.actions.cancel')}
        loading={busy('cancelled')}
        onConfirm={() => run('cancelled')}
      />
    </>
  );
}

const DEFAULT_DAY = (dayOfWeek: number): WorkingDayDTO => ({ dayOfWeek, isOpen: false, open: null, close: null });

/** Weekly working hours of one chair. Saving checks nothing client-side that the server doesn't check again. */
export function ScheduleEditor({ base }: { base: string }) {
  const query = useWorkingHours(base);
  return (
    <QueryState
      query={query}
      skeleton={<Skeleton className="h-96 w-full rounded-md" />}
      children={(data) => <ScheduleForm base={base} initial={data.days} />}
    />
  );
}

function ScheduleForm({ base, initial }: { base: string; initial: WorkingDayDTO[] }) {
  const { t, formatDate } = useI18n();
  const toast = useToast();
  const save = useSaveWorkingHours(base);
  const [days, setDays] = useState<WorkingDayDTO[] | null>(initial);
  const weekday = (d: number) =>
    // Noon UTC lands on the same calendar day in any business time zone; formatDate covers Kyrgyz without ICU data.
    formatDate(Date.UTC(2024, 0, 7 + d, 12), { weekday: 'long' });
  const setDay = (dow: number, patch: Partial<WorkingDayDTO>) =>
    setDays((prev) => (prev ?? []).map((d) => (d.dayOfWeek === dow ? { ...d, ...patch } : d)));
  const invalid = days?.some((d) => d.isOpen && (!d.open || !d.close || d.open >= d.close)) ?? false;

  return (
    <Panel title={t('staff.schedule.title')}>
      <p className="text-[0.9rem] text-muted">{t('staff.schedule.text')}</p>
      <ul className="flex flex-col divide-y divide-line-soft">
        {WEEK_MONDAY_FIRST.map((dow) => {
          const d = days?.find((x) => x.dayOfWeek === dow) ?? DEFAULT_DAY(dow);
          const bad = d.isOpen && (!d.open || !d.close || d.open >= d.close);
          return (
            <li key={dow} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-6">
              <Switch
                checked={d.isOpen}
                onCheckedChange={(on) =>
                  setDay(
                    dow,
                    on
                      ? { isOpen: true, open: d.open ?? '10:00', close: d.close ?? '20:00' }
                      : { isOpen: false, open: null, close: null },
                  )
                }
                label={weekday(dow)}
                className="sm:w-56"
              />
              {d.isOpen ? (
                <div className="flex items-center gap-3">
                  <Input
                    type="time"
                    step={300}
                    aria-label={`${weekday(dow)} — ${t('staff.schedule.open')}`}
                    value={d.open ?? ''}
                    onChange={(e) => setDay(dow, { open: e.target.value })}
                    className="w-32"
                  />
                  <span aria-hidden className="text-muted">
                    —
                  </span>
                  <Input
                    type="time"
                    step={300}
                    aria-label={`${weekday(dow)} — ${t('staff.schedule.close')}`}
                    value={d.close ?? ''}
                    onChange={(e) => setDay(dow, { close: e.target.value })}
                    className="w-32"
                    aria-invalid={bad || undefined}
                  />
                  {bad && <span className="text-[0.8rem] text-danger">{t('staff.schedule.invalid')}</span>}
                </div>
              ) : (
                <span className="text-[0.9rem] text-faint">{t('staff.schedule.dayOff')}</span>
              )}
            </li>
          );
        })}
      </ul>
      <Button
        className="self-start"
        loading={save.isPending}
        disabled={!days || invalid}
        onClick={() =>
          days &&
          save.mutate(
            [...days].sort((a, b) => a.dayOfWeek - b.dayOfWeek),
            { onSuccess: () => toast.success(t('staff.schedule.saved')), onError: () => toast.error(t('auth.errors.generic')) },
          )
        }
      >
        {t('actions.save')}
      </Button>
    </Panel>
  );
}

/** Time off / breaks. Overlapping active bookings are reported by the server (409 BOOKING_CONFLICT). */
export function BlockedTimeManager({ base }: { base: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const settings = useSettings();
  const bt = useBusinessTime();
  const query = useBlockedTimes(base);
  const add = useAddBlockedTime(base);
  const remove = useDeleteBlockedTime(base);
  const today = todayIn(bt.timeZone);
  const [form, setForm] = useState({ startDay: today, startTime: '13:00', endDay: today, endTime: '14:00', reason: '' });
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    const start = zonedToUtc(form.startDay, form.startTime, bt.timeZone);
    const end = zonedToUtc(form.endDay, form.endTime, bt.timeZone);
    if (start >= end) return setError(t('staff.blocked.order'));
    add.mutate(
      { start, end, reason: form.reason.trim() || null },
      {
        onSuccess: () => {
          toast.success(t('staff.blocked.added'));
          setForm((f) => ({ ...f, reason: '' }));
        },
        onError: (err) => {
          if (err instanceof ApiError && err.code === 'BOOKING_CONFLICT') setError(t('staff.blocked.conflict'));
          else if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') setError(t('staff.blocked.tooLong'));
          else setError(t('auth.errors.generic'));
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <Panel title={t('staff.blocked.add')}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t('staff.blocked.from')}>
            {(p) => (
              <Input
                {...p}
                type="date"
                min={today}
                value={form.startDay}
                onChange={(e) =>
                  setForm({
                    ...form,
                    startDay: e.target.value,
                    endDay: form.endDay < e.target.value ? e.target.value : form.endDay,
                  })
                }
              />
            )}
          </Field>
          <Field label={t('appointments.time')}>
            {(p) => (
              <Input
                {...p}
                type="time"
                step={300}
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              />
            )}
          </Field>
          <Field label={t('staff.blocked.to')}>
            {(p) => (
              <Input
                {...p}
                type="date"
                min={form.startDay}
                value={form.endDay}
                onChange={(e) => setForm({ ...form, endDay: e.target.value })}
              />
            )}
          </Field>
          <Field label={t('appointments.time')}>
            {(p) => (
              <Input
                {...p}
                type="time"
                step={300}
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              />
            )}
          </Field>
        </div>
        <Field label={t('staff.blocked.reason')} optional>
          {(p) => (
            <Input {...p} maxLength={200} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          )}
        </Field>
        {error && (
          <p role="alert" className="text-[0.9rem] text-danger">
            {error}
          </p>
        )}
        <p className="text-[0.8rem] text-muted">{t('staff.blocked.tz', { tz: settings.data?.timezone ?? bt.timeZone })}</p>
        <Button className="self-start" leftIcon={<Ban />} loading={add.isPending} onClick={submit}>
          {t('staff.blocked.addAction')}
        </Button>
      </Panel>
      <Panel title={t('staff.blocked.list')}>
        <QueryState
          query={query}
          skeleton={<Skeleton className="h-32 w-full" />}
          isEmpty={(d) => d.length === 0}
          empty={
            <EmptyState
              compact
              icon={<CalendarClock />}
              title={t('staff.blocked.emptyTitle')}
              description={t('staff.blocked.emptyText')}
            />
          }
          children={(items) => (
            <ul className="flex flex-col divide-y divide-line-soft">
              {items.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex flex-col">
                    <span className="text-ivory">
                      {bt.day(b.start)} {bt.time(b.start)} — {bt.day(b.end) === bt.day(b.start) ? '' : `${bt.day(b.end)} `}
                      {bt.time(b.end)}
                    </span>
                    {b.reason && <span className="text-[0.85rem] text-muted">{b.reason}</span>}
                  </div>
                  <Button variant="ghost" size="sm" leftIcon={<Trash2 />} onClick={() => setDeleting(b.id)}>
                    {t('actions.delete')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        />
      </Panel>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting, {
            onSuccess: () => setDeleting(null),
            onError: () => {
              setDeleting(null);
              toast.error(t('auth.errors.generic'));
            },
          })
        }
      />
    </div>
  );
}

const RANGES = [7, 30, 90] as const;

/** Real per-chair statistics for a chosen range (computed on the server from appointments). */
export function StatsPanel({ base }: { base: string }) {
  const { t, formatPrice } = useI18n();
  const bt = useBusinessTime();
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const to = todayIn(bt.timeZone);
  const from = addDays(to, -(days - 1));
  const query = useStaffStats(base, from, to);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('staff.stats.range')}>
        {RANGES.map((r) => (
          <Button
            key={r}
            size="sm"
            variant={r === days ? 'primary' : 'ghost'}
            aria-pressed={r === days}
            onClick={() => setDays(r)}
          >
            {t('staff.stats.lastDays', { count: r })}
          </Button>
        ))}
      </div>
      <QueryState
        query={query}
        skeleton={<Skeleton className="h-40 w-full rounded-md" />}
        children={(s) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatTile label={t('staff.stats.revenue')} value={formatPrice(s.revenue, s.currency)} />
            <StatTile label={t('status.completed')} value={String(s.completed)} />
            <StatTile label={t('staff.stats.upcoming')} value={String(s.upcoming)} />
            <StatTile label={t('status.no_show')} value={String(s.noShow)} />
            <StatTile label={t('status.cancelled')} value={String(s.cancelled)} />
            <StatTile
              label={t('staff.stats.rating')}
              value={s.rating !== null ? s.rating.toFixed(1) : '—'}
              hint={t('common.reviewsCount', { count: s.ratingCount })}
            />
          </div>
        )}
      />
    </div>
  );
}
