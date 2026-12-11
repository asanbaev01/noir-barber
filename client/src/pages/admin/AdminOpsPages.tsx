import { useState, type ReactNode } from 'react';
import { CalendarClock, Inbox, MessageSquareQuote, RefreshCw, Search, Send, Users } from 'lucide-react';
import { Link } from 'react-router';
import {
  APPOINTMENT_STATUSES,
  type AppointmentDTO,
  type AppointmentStatusValue,
  type NotificationJobDTO,
  type WorkingDayDTO,
} from '@noir/shared';
import { settingsInputSchema, type SettingsInput } from '@noir/shared/schemas';
import { QueryState } from '@/components/data/QueryState';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StatTile } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { ResponsiveTable } from '@/components/ui/ResponsiveTable';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { Switch } from '@/components/ui/Toggle';
import {
  useAdminAppointments,
  useAdminList,
  useAdminReviews,
  useAdminSettings,
  useAnalytics,
  useCustomers,
  useModerateReview,
  useNotificationLog,
  usePrivateSettings,
  useRetryNotification,
  useRunTick,
  useSavePrivateSettings,
  useSaveSettings,
  useSetCustomerDisabled,
} from '@/features/admin/api';
import { DailyBars, RankedBars } from '@/features/admin/charts';
import { LocalizedField } from '@/features/admin/fields';
import { useBusinessTime } from '@/features/appointments/AppointmentCard';
import { PageStack, Panel } from '@/features/dashboard/ui';
import { BlockedTimeManager, ScheduleEditor, StatsPanel, StatusActions } from '@/features/staff/components';
import { useI18n } from '@/i18n';
import { addDays, todayIn, WEEK_MONDAY_FIRST } from '@/utils/businessDate';

const block = <Skeleton className="h-48 w-full rounded-md" />;

/* ───────── Overview ───────── */

export function AdminOverviewPage() {
  const { t, formatPrice } = useI18n();
  const bt = useBusinessTime();
  const today = todayIn(bt.timeZone);
  const todays = useAdminAppointments({ from: today, to: today });
  const month = useAnalytics(addDays(today, -29), today);
  const pending = useAdminReviews('pending', 1);
  const failed = useNotificationLog('failed', 1);
  const active = todays.data?.filter((a) => a.status === 'pending' || a.status === 'confirmed') ?? [];
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.overview')}</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t('admin.overview.today')}
          value={todays.data ? String(todays.data.filter((a) => a.status !== 'cancelled').length) : '—'}
        />
        <StatTile
          label={t('admin.overview.revenue30')}
          value={month.data ? formatPrice(month.data.revenue, month.data.currency) : '—'}
        />
        <StatTile label={t('admin.overview.pendingReviews')} value={pending.data ? String(pending.data.meta.total) : '—'} />
        <StatTile label={t('admin.overview.failedNotifications')} value={failed.data ? String(failed.data.meta.total) : '—'} />
      </div>
      <Panel
        title={t('admin.overview.next')}
        action={
          <Link to="/admin/appointments" className="text-[0.85rem] text-gold-light link-underline">
            {t('actions.viewAll')}
          </Link>
        }
      >
        <QueryState
          query={todays}
          skeleton={block}
          isEmpty={() => active.length === 0}
          empty={
            <EmptyState
              compact
              icon={<CalendarClock />}
              title={t('staff.today.emptyTitle')}
              description={t('staff.today.emptyText')}
            />
          }
          children={() => <AppointmentsTable rows={active} />}
        />
      </Panel>
    </PageStack>
  );
}

function AppointmentsTable({ rows }: { rows: AppointmentDTO[] }) {
  const { t, l, formatPrice } = useI18n();
  const bt = useBusinessTime();
  return (
    <ResponsiveTable
      caption={t('dashboard.nav.appointments')}
      rows={rows}
      getRowId={(a) => a.id}
      columns={[
        {
          key: 'when',
          header: t('appointments.date'),
          primary: true,
          cell: (a) => `${bt.day(a.start)} · ${bt.time(a.start)}–${bt.time(a.end)}`,
        },
        {
          key: 'customer',
          header: t('appointments.customer'),
          cell: (a) => (a.customer ? `${a.customer.name}${a.customer.phone ? ` · ${a.customer.phone}` : ''}` : '—'),
        },
        { key: 'service', header: t('booking.steps.service'), cell: (a) => l(a.service.name) },
        { key: 'barber', header: t('booking.steps.barber'), cell: (a) => a.barber.fullName },
        {
          key: 'price',
          header: t('appointments.price'),
          cell: (a) => formatPrice(a.service.price, a.service.currency),
          align: 'right',
        },
        { key: 'status', header: t('admin.fields.status'), cell: (a) => <StatusBadge status={a.status} /> },
      ]}
      actions={(a) => (
        <div className="flex flex-wrap justify-end gap-1">
          <StatusActions appointment={a} role="admin" base="/admin" />
        </div>
      )}
    />
  );
}

/* ───────── Analytics ───────── */

const RANGES = [7, 30, 90, 365] as const;

export function AdminAnalyticsPage() {
  const { t, l, formatPrice } = useI18n();
  const bt = useBusinessTime();
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [table, setTable] = useState(false);
  const to = todayIn(bt.timeZone);
  const query = useAnalytics(addDays(to, -(days - 1)), to);
  return (
    <PageStack>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.analytics')}</h1>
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
      </div>
      <QueryState
        query={query}
        skeleton={block}
        children={(a) => {
          const money = (n: number) => formatPrice(n, a.currency);
          return (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile label={t('staff.stats.revenue')} value={money(a.revenue)} hint={t('admin.analytics.revenueHint')} />
                <StatTile
                  label={t('status.completed')}
                  value={String(a.appointments.completed)}
                  hint={t('admin.analytics.ofTotal', { total: a.total })}
                />
                <StatTile
                  label={t('admin.analytics.averageTicket')}
                  value={a.averageTicket !== null ? money(Math.round(a.averageTicket)) : '—'}
                />
                <StatTile label={t('admin.analytics.newCustomers')} value={String(a.newCustomers)} />
              </div>
              <Panel
                title={t('admin.analytics.revenueByDay')}
                action={<Switch checked={table} onCheckedChange={setTable} label={t('admin.analytics.table')} />}
              >
                {table ? (
                  <ResponsiveTable
                    caption={t('admin.analytics.revenueByDay')}
                    rows={a.byDay}
                    getRowId={(d) => d.date}
                    columns={[
                      { key: 'd', header: t('appointments.date'), cell: (d) => d.date, primary: true },
                      { key: 'r', header: t('staff.stats.revenue'), cell: (d) => money(d.revenue), align: 'right' },
                      { key: 'n', header: t('dashboard.nav.appointments'), cell: (d) => d.appointments, align: 'right' },
                    ]}
                  />
                ) : (
                  <DailyBars
                    label={t('admin.analytics.revenueCompleted')}
                    data={a.byDay.map((d) => ({ date: d.date, value: d.revenue }))}
                    format={money}
                  />
                )}
              </Panel>
              <div className="grid gap-6 lg:grid-cols-2">
                <Panel title={t('admin.analytics.byBarber')}>
                  {a.byBarber.length ? (
                    <RankedBars
                      label={t('staff.stats.revenue')}
                      rows={a.byBarber.map((b) => ({ key: b.barber.id, name: b.barber.fullName, value: b.revenue }))}
                      format={money}
                    />
                  ) : (
                    <EmptyState compact title={t('admin.analytics.noData')} />
                  )}
                </Panel>
                <Panel title={t('admin.analytics.byService')}>
                  {a.byService.length ? (
                    <RankedBars
                      label={t('staff.stats.revenue')}
                      rows={a.byService.map((s) => ({ key: s.id, name: l(s.name), value: s.revenue }))}
                      format={money}
                    />
                  ) : (
                    <EmptyState compact title={t('admin.analytics.noData')} />
                  )}
                </Panel>
              </div>
              <Panel title={t('admin.analytics.statuses')}>
                <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {APPOINTMENT_STATUSES.map((s) => (
                    <div key={s} className="flex flex-col gap-1">
                      <dt>
                        <StatusBadge status={s} />
                      </dt>
                      <dd className="font-display text-3xl text-ivory tabular">{a.appointments[s]}</dd>
                    </div>
                  ))}
                </dl>
              </Panel>
            </>
          );
        }}
      />
    </PageStack>
  );
}

/* ───────── Appointments ───────── */

export function AdminAppointmentsPage() {
  const { t } = useI18n();
  const bt = useBusinessTime();
  const today = todayIn(bt.timeZone);
  const barbers = useAdminList('barbers');
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 6));
  const [barberId, setBarberId] = useState('');
  const [status, setStatus] = useState<AppointmentStatusValue | ''>('');
  const valid = from <= to;
  const query = useAdminAppointments({
    from,
    to: valid ? to : from,
    barberId: barberId || undefined,
    status: status || undefined,
  });
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.appointments')}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={t('staff.blocked.from')}>
          {(p) => <Input {...p} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />}
        </Field>
        <Field label={t('staff.blocked.to')} error={valid ? undefined : t('staff.blocked.order')}>
          {(p) => <Input {...p} type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} />}
        </Field>
        <Field label={t('booking.steps.barber')}>
          {(p) => (
            <Select {...p} value={barberId} onChange={(e) => setBarberId(e.target.value)}>
              <option value="">{t('admin.all')}</option>
              {(barbers.data?.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {String(b.fullName)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('admin.fields.status')}>
          {(p) => (
            <Select {...p} value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatusValue | '')}>
              <option value="">{t('admin.all')}</option>
              {APPOINTMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <QueryState
        query={query}
        skeleton={block}
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<CalendarClock />}
            title={t('admin.appointments.emptyTitle')}
            description={t('admin.appointments.emptyText')}
          />
        }
        children={(rows) => <AppointmentsTable rows={rows} />}
      />
    </PageStack>
  );
}

/* ───────── Customers ───────── */

export function AdminCustomersPage() {
  const { t, formatDate } = useI18n();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const query = useCustomers(page, applied);
  const setDisabled = useSetCustomerDisabled();
  const [target, setTarget] = useState<{ id: string; name: string; disabled: boolean } | null>(null);
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.customers')}</h1>
      <form
        role="search"
        className="flex max-w-xl gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(search.trim());
        }}
      >
        <Input
          aria-label={t('form.search')}
          placeholder={t('admin.customers.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search />}
          className="flex-1"
        />
        <Button type="submit" variant="secondary">
          {t('form.search')}
        </Button>
      </form>
      <QueryState
        query={query}
        skeleton={block}
        isEmpty={(d) => d.data.length === 0}
        empty={
          <EmptyState icon={<Users />} title={t('admin.customers.emptyTitle')} description={t('admin.customers.emptyText')} />
        }
        children={(d) => (
          <>
            <ResponsiveTable
              caption={t('dashboard.nav.customers')}
              rows={d.data}
              getRowId={(c) => c.id}
              columns={[
                { key: 'name', header: t('form.name'), cell: (c) => c.name, primary: true },
                {
                  key: 'contact',
                  header: t('form.email'),
                  cell: (c) => (
                    <span className="flex flex-col">
                      <span className="break-all">{c.email}</span>
                      <span className="text-muted">{c.phone ?? '—'}</span>
                    </span>
                  ),
                },
                {
                  key: 'visits',
                  header: t('staff.customers.visits'),
                  cell: (c) => `${c.completed} / ${c.appointments}`,
                  align: 'right',
                },
                {
                  key: 'last',
                  header: t('staff.customers.lastVisit'),
                  cell: (c) => (c.lastVisit ? formatDate(c.lastVisit, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'),
                },
                {
                  key: 'state',
                  header: t('admin.fields.status'),
                  cell: (c) =>
                    c.disabled ? (
                      <Badge tone="danger" dot>
                        {t('admin.customers.disabled')}
                      </Badge>
                    ) : (
                      <Badge tone="success" dot>
                        {t('admin.fields.active')}
                      </Badge>
                    ),
                },
              ]}
              actions={(c) => (
                <Button size="sm" variant="ghost" onClick={() => setTarget({ id: c.id, name: c.name, disabled: !c.disabled })}>
                  {c.disabled ? t('admin.customers.enable') : t('admin.customers.disable')}
                </Button>
              )}
            />
            <Pagination page={d.meta.page} pages={d.meta.pages} onChange={setPage} />
          </>
        )}
      />
      <ConfirmDialog
        open={target !== null}
        onClose={() => setTarget(null)}
        destructive={target?.disabled}
        title={
          target ? `${target.disabled ? t('admin.customers.disable') : t('admin.customers.enable')}: ${target.name}` : undefined
        }
        description={target?.disabled ? t('admin.customers.disableText') : t('admin.customers.enableText')}
        loading={setDisabled.isPending}
        onConfirm={() =>
          target &&
          setDisabled.mutate(
            { id: target.id, disabled: target.disabled },
            {
              onSuccess: () => {
                setTarget(null);
                toast.success(t('admin.saved'));
              },
              onError: () => {
                setTarget(null);
                toast.error(t('auth.errors.generic'));
              },
            },
          )
        }
      />
    </PageStack>
  );
}

/* ───────── Schedules / blocked time / per-barber stats ───────── */

function BarberPicker({ children }: { children: (barberId: string) => ReactNode }) {
  const { t } = useI18n();
  const barbers = useAdminList('barbers');
  const [chosen, setId] = useState('');
  // Until the admin picks one, the first barber is shown.
  const id = chosen || barbers.data?.data[0]?.id || '';
  return (
    <QueryState
      query={barbers}
      skeleton={block}
      isEmpty={(d) => d.data.length === 0}
      empty={<EmptyState title={t('admin.emptyTitle')} description={t('admin.barbers.none')} />}
      children={(d) => (
        <>
          <Field label={t('booking.steps.barber')} className="max-w-sm">
            {(p) => (
              <Select {...p} value={id} onChange={(e) => setId(e.target.value)}>
                {d.data.map((b) => (
                  <option key={b.id} value={b.id}>
                    {String(b.fullName)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {id && <div key={id}>{children(id)}</div>}
        </>
      )}
    />
  );
}

export function AdminSchedulesPage() {
  const { t } = useI18n();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.schedule')}</h1>
      <BarberPicker>
        {(id) => (
          <div className="flex flex-col gap-6">
            <ScheduleEditor base={`/admin/barbers/${encodeURIComponent(id)}`} />
            <Panel title={t('dashboard.nav.stats')}>
              <StatsPanel base={`/admin/barbers/${encodeURIComponent(id)}`} />
            </Panel>
          </div>
        )}
      </BarberPicker>
    </PageStack>
  );
}

export function AdminBlockedPage() {
  const { t } = useI18n();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.blockedTime')}</h1>
      <BarberPicker>{(id) => <BlockedTimeManager base={`/admin/barbers/${encodeURIComponent(id)}`} />}</BarberPicker>
    </PageStack>
  );
}

/* ───────── Reviews moderation ───────── */

const REVIEW_TABS = ['pending', 'approved', 'rejected'] as const;

export function AdminReviewsPage() {
  const { t, l, formatDate } = useI18n();
  const toast = useToast();
  const [status, setStatus] = useState<(typeof REVIEW_TABS)[number]>('pending');
  const [page, setPage] = useState(1);
  const query = useAdminReviews(status, page);
  const moderate = useModerateReview();
  const act = (id: string, next: 'approved' | 'rejected') =>
    moderate.mutate(
      { id, status: next },
      {
        onSuccess: () => toast.success(t(next === 'approved' ? 'admin.reviews.approved' : 'admin.reviews.rejected')),
        onError: () => toast.error(t('auth.errors.generic')),
      },
    );
  const busy = (id: string, s: string) => moderate.isPending && moderate.variables?.id === id && moderate.variables.status === s;
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.reviews')}</h1>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('admin.fields.status')}>
        {REVIEW_TABS.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === status ? 'primary' : 'ghost'}
            aria-pressed={s === status}
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
          >
            {t(`account.reviews.status.${s}`)}
          </Button>
        ))}
      </div>
      <QueryState
        query={query}
        skeleton={block}
        isEmpty={(d) => d.data.length === 0}
        empty={
          <EmptyState
            icon={<MessageSquareQuote />}
            title={t('admin.reviews.emptyTitle')}
            description={t('admin.reviews.emptyText')}
          />
        }
        children={(d) => (
          <>
            <ul className="flex flex-col gap-4">
              {d.data.map((r) => (
                <li key={r.id} className="flex flex-col gap-3 rounded-md border border-line-soft bg-noir-surface p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[0.85rem] text-muted">
                    <span>
                      <span className="text-ivory">{r.authorName}</span> · {r.barber.fullName}
                      {r.serviceName ? ` · ${l(r.serviceName)}` : ''}
                    </span>
                    <time dateTime={r.createdAt}>
                      {formatDate(r.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </time>
                  </div>
                  <span className="text-gold" role="img" aria-label={t('common.rating', { value: r.rating })}>
                    {'★'.repeat(r.rating)}
                    <span className="text-faint">{'★'.repeat(5 - r.rating)}</span>
                  </span>
                  <p className="text-[0.95rem] leading-relaxed text-ivory/90">{r.comment}</p>
                  <div className="flex gap-2">
                    {r.status !== 'approved' && (
                      <Button size="sm" loading={busy(r.id, 'approved')} onClick={() => act(r.id, 'approved')}>
                        {t('admin.reviews.approve')}
                      </Button>
                    )}
                    {r.status !== 'rejected' && (
                      <Button size="sm" variant="ghost" loading={busy(r.id, 'rejected')} onClick={() => act(r.id, 'rejected')}>
                        {t('admin.reviews.reject')}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={d.meta.page} pages={d.meta.pages} onChange={setPage} />
          </>
        )}
      />
    </PageStack>
  );
}

/* ───────── Notifications log ───────── */

const JOB_TONE = { queued: 'info', processing: 'info', sent: 'success', failed: 'danger', skipped: 'neutral' } as const;
const JOB_STATUSES = ['queued', 'processing', 'sent', 'failed', 'skipped'] as const;

export function AdminNotificationsPage() {
  const { t, formatDate } = useI18n();
  const toast = useToast();
  const [status, setStatus] = useState<NotificationJobDTO['status'] | ''>('');
  const [page, setPage] = useState(1);
  const query = useNotificationLog(status || undefined, page);
  const retry = useRetryNotification();
  const tick = useRunTick();
  return (
    <PageStack>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.notifications')}</h1>
        <Button
          variant="secondary"
          leftIcon={<Send />}
          loading={tick.isPending}
          onClick={() =>
            tick.mutate(undefined, {
              onSuccess: (r) => toast.success(t('admin.notifications.ticked', { reminders: r.reminders, retried: r.retried })),
              onError: () => toast.error(t('auth.errors.generic')),
            })
          }
        >
          {t('admin.notifications.tick')}
        </Button>
      </div>
      {query.data && (
        <Panel title={t('admin.notifications.channels')}>
          <ul className="flex flex-wrap gap-3">
            {(['in_app', 'email', 'telegram'] as const).map((c) => (
              <li key={c}>
                <Badge tone={query.data.channels[c] ? 'success' : 'warning'} dot>
                  {t(`admin.notifications.channel.${c}`)}:{' '}
                  {query.data.channels[c] ? t('admin.notifications.configured') : t('admin.notifications.notConfigured')}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="text-[0.8rem] text-muted">{t('admin.notifications.channelsText')}</p>
        </Panel>
      )}
      <Field label={t('admin.fields.status')} className="max-w-xs">
        {(p) => (
          <Select
            {...p}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as NotificationJobDTO['status'] | '');
              setPage(1);
            }}
          >
            <option value="">{t('admin.all')}</option>
            {JOB_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`admin.notifications.status.${s}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <QueryState
        query={query}
        skeleton={block}
        isEmpty={(d) => d.data.length === 0}
        empty={
          <EmptyState icon={<Inbox />} title={t('notifications.emptyTitle')} description={t('admin.notifications.emptyText')} />
        }
        children={(d) => (
          <>
            <ResponsiveTable
              caption={t('dashboard.nav.notifications')}
              rows={d.data}
              getRowId={(j) => j.id}
              columns={[
                {
                  key: 'type',
                  header: t('admin.notifications.type'),
                  primary: true,
                  cell: (j) => t(`admin.notifications.types.${j.type}`),
                },
                {
                  key: 'channel',
                  header: t('admin.notifications.channelCol'),
                  cell: (j) => t(`admin.notifications.channel.${j.channel}`),
                },
                {
                  key: 'to',
                  header: t('admin.notifications.recipient'),
                  cell: (j) => <span className="break-all">{j.recipient}</span>,
                },
                {
                  key: 'status',
                  header: t('admin.fields.status'),
                  cell: (j) => (
                    <span className="flex flex-col gap-1">
                      <Badge tone={JOB_TONE[j.status]} dot>
                        {t(`admin.notifications.status.${j.status}`)} · {j.attempts}
                      </Badge>
                      {j.lastError && <span className="text-[0.75rem] break-all text-muted">{j.lastError}</span>}
                    </span>
                  ),
                },
                {
                  key: 'at',
                  header: t('appointments.date'),
                  cell: (j) =>
                    formatDate(j.updatedAt, {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      hourCycle: 'h23',
                    }),
                },
              ]}
              actions={(j) =>
                j.status === 'failed' || j.status === 'skipped' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<RefreshCw />}
                    loading={retry.isPending && retry.variables === j.id}
                    onClick={() =>
                      retry.mutate(j.id, {
                        onSuccess: () => toast.success(t('admin.notifications.retried')),
                        onError: () => toast.error(t('auth.errors.generic')),
                      })
                    }
                  >
                    {t('actions.retry')}
                  </Button>
                ) : null
              }
            />
            <Pagination page={d.meta.page} pages={d.meta.pages} onChange={setPage} />
          </>
        )}
      />
    </PageStack>
  );
}

/* ───────── Settings ───────── */

export function AdminSettingsPage() {
  const { t } = useI18n();
  const query = useAdminSettings();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.settings')}</h1>
      <QueryState query={query} skeleton={block} children={(s) => <SettingsForm initial={s as unknown as SettingsInput} />} />
      <TelegramPanel />
    </PageStack>
  );
}

const SOCIALS = ['instagram', 'telegram', 'whatsapp'] as const;

function SettingsForm({ initial }: { initial: SettingsInput }) {
  const { t, formatDate } = useI18n();
  const toast = useToast();
  const save = useSaveSettings();
  const [v, setV] = useState<SettingsInput>({
    businessName: initial.businessName,
    address: initial.address,
    phone: initial.phone,
    email: initial.email,
    currency: initial.currency,
    timezone: initial.timezone,
    mapUrl: initial.mapUrl ?? null,
    socials: initial.socials ?? {},
    workingHours: initial.workingHours,
    booking: initial.booking,
  });
  const [error, setError] = useState<string | null>(null);
  const weekday = (d: number) =>
    // Noon UTC lands on the same calendar day in any business time zone; formatDate covers Kyrgyz without ICU data.
    formatDate(Date.UTC(2024, 0, 7 + d, 12), { weekday: 'long' });
  const setDay = (dow: number, patch: Partial<WorkingDayDTO>) =>
    setV({ ...v, workingHours: v.workingHours.map((d) => (d.dayOfWeek === dow ? { ...d, ...patch } : d)) });
  const setSocial = (key: (typeof SOCIALS)[number], value: string) => {
    const socials = { ...v.socials };
    if (value.trim()) socials[key] = value.trim();
    else delete socials[key];
    setV({ ...v, socials });
  };
  const num = (s: string) => (s === '' ? 0 : Number(s));
  const setBooking = (patch: Partial<SettingsInput['booking']>) => setV({ ...v, booking: { ...v.booking, ...patch } });
  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = settingsInputSchema.safeParse(v);
        if (!parsed.success) {
          const issue = parsed.error.issues[0];
          setError(`${t('admin.errors.validation')}${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}`);
          return;
        }
        setError(null);
        save.mutate(parsed.data, {
          onSuccess: () => toast.success(t('admin.saved')),
          onError: () => setError(t('auth.errors.generic')),
        });
      }}
    >
      <Panel title={t('admin.settings.business')}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t('admin.settings.name')} required>
            {(p) => <Input {...p} value={v.businessName} onChange={(e) => setV({ ...v, businessName: e.target.value })} />}
          </Field>
          <Field label={t('form.phone')} required hint="+996…">
            {(p) => <Input {...p} type="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />}
          </Field>
          <Field label={t('form.email')} required>
            {(p) => <Input {...p} type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />}
          </Field>
          <Field label={t('admin.settings.mapUrl')} optional>
            {(p) => (
              <Input
                {...p}
                type="url"
                value={v.mapUrl ?? ''}
                onChange={(e) => setV({ ...v, mapUrl: e.target.value.trim() || null })}
              />
            )}
          </Field>
          <Field label={t('admin.settings.currency')} required>
            {(p) => (
              <Input
                {...p}
                maxLength={3}
                value={v.currency}
                onChange={(e) => setV({ ...v, currency: e.target.value.toUpperCase() })}
              />
            )}
          </Field>
          <Field label={t('admin.settings.timezone')} required hint="Asia/Bishkek">
            {(p) => <Input {...p} value={v.timezone} onChange={(e) => setV({ ...v, timezone: e.target.value })} />}
          </Field>
        </div>
        <LocalizedField
          label={t('admin.settings.address')}
          value={v.address}
          maxLength={200}
          onChange={(address) => setV({ ...v, address })}
        />
        <div className="grid gap-4 md:grid-cols-3">
          {SOCIALS.map((k) => (
            <Field key={k} label={k[0]!.toUpperCase() + k.slice(1)} optional hint="https://…">
              {(p) => <Input {...p} type="url" value={v.socials[k] ?? ''} onChange={(e) => setSocial(k, e.target.value)} />}
            </Field>
          ))}
        </div>
      </Panel>
      <Panel title={t('admin.settings.hours')}>
        <ul className="flex flex-col divide-y divide-line-soft">
          {WEEK_MONDAY_FIRST.map((dow) => {
            const d = v.workingHours.find((x) => x.dayOfWeek === dow);
            if (!d) return null;
            return (
              <li key={dow} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:gap-6">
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
                {d.isOpen && (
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
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title={t('admin.settings.booking')}>
        <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t('admin.settings.interval')}>
            {(p) => (
              <Select
                {...p}
                value={v.booking.slotIntervalMin}
                onChange={(e) => setBooking({ slotIntervalMin: Number(e.target.value) as 15 | 30 })}
              >
                <option value={15}>15</option>
                <option value={30}>30</option>
              </Select>
            )}
          </Field>
          <Field label={t('admin.settings.lead')}>
            {(p) => (
              <Input
                {...p}
                type="number"
                min={0}
                max={1440}
                value={v.booking.minLeadTimeMin}
                onChange={(e) => setBooking({ minLeadTimeMin: num(e.target.value) })}
              />
            )}
          </Field>
          <Field label={t('admin.settings.advance')}>
            {(p) => (
              <Input
                {...p}
                type="number"
                min={1}
                max={180}
                value={v.booking.maxAdvanceDays}
                onChange={(e) => setBooking({ maxAdvanceDays: num(e.target.value) })}
              />
            )}
          </Field>
          <Field label={t('admin.settings.cancelWindow')}>
            {(p) => (
              <Input
                {...p}
                type="number"
                min={0}
                max={168}
                value={v.booking.cancellationWindowHours}
                onChange={(e) => setBooking({ cancellationWindowHours: num(e.target.value) })}
              />
            )}
          </Field>
        </div>
      </Panel>
      {error && (
        <p role="alert" className="text-[0.9rem] text-danger">
          {error}
        </p>
      )}
      <Button type="submit" loading={save.isPending} className="self-start">
        {t('actions.save')}
      </Button>
    </form>
  );
}

function TelegramPanel() {
  const { t } = useI18n();
  const toast = useToast();
  const query = usePrivateSettings();
  const save = useSavePrivateSettings();
  const [text, setText] = useState<string | null>(null);
  const value = text ?? query.data?.telegramChatIds.join('\n') ?? '';
  return (
    <Panel title={t('admin.settings.telegram')}>
      <p className="text-[0.85rem] text-muted">{t('admin.settings.telegramText')}</p>
      <Field label={t('admin.settings.chatIds')} optional>
        {(p) => <Textarea {...p} rows={3} value={value} onChange={(e) => setText(e.target.value)} />}
      </Field>
      <Button
        variant="secondary"
        className="self-start"
        loading={save.isPending}
        onClick={() =>
          save.mutate(
            {
              telegramChatIds: value
                .split(/[\s,]+/)
                .map((s) => s.trim())
                .filter(Boolean),
            },
            { onSuccess: () => toast.success(t('admin.saved')), onError: () => toast.error(t('admin.errors.validation')) },
          )
        }
      >
        {t('actions.save')}
      </Button>
    </Panel>
  );
}
