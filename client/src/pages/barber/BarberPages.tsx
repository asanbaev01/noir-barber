import { useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { Link } from 'react-router';
import type { AppointmentDTO } from '@noir/shared';
import { QueryState } from '@/components/data/QueryState';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { Button } from '@/components/ui/Button';
import { StatTile } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { ResponsiveTable } from '@/components/ui/ResponsiveTable';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/Badge';
import { AppointmentCard, useBusinessTime } from '@/features/appointments/AppointmentCard';
import { useSession } from '@/features/auth/session';
import { useBarber } from '@/features/catalog/api';
import { PageStack, Panel } from '@/features/dashboard/ui';
import { useBarberAppointments, useBarberCustomers, useBarberProfile } from '@/features/staff/api';
import { BlockedTimeManager, ScheduleEditor, StatsPanel, StatusActions } from '@/features/staff/components';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { addDays, dayToDate, todayIn, weekStart } from '@/utils/businessDate';

const skeleton = (
  <div className="flex flex-col gap-4">
    <Skeleton className="h-40 w-full rounded-md" />
    <Skeleton className="h-40 w-full rounded-md" />
  </div>
);

function AppointmentList({ items, empty }: { items: AppointmentDTO[]; empty: { title: string; text: string } }) {
  if (!items.length) return <EmptyState compact icon={<CalendarClock />} title={empty.title} description={empty.text} />;
  return (
    <ul className="flex flex-col gap-4">
      {items.map((a) => (
        <li key={a.id}>
          <AppointmentCard
            appointment={a}
            showCustomer
            actions={<StatusActions appointment={a} role="barber" base="/barber" />}
          />
        </li>
      ))}
    </ul>
  );
}

export function BarberTodayPage() {
  const { t } = useI18n();
  const { user } = useSession();
  const bt = useBusinessTime();
  const today = todayIn(bt.timeZone);
  const query = useBarberAppointments(today, today);
  const active = query.data?.filter((a) => a.status === 'pending' || a.status === 'confirmed') ?? [];
  return (
    <PageStack>
      <header className="flex flex-col gap-2">
        <span className="eyebrow">{bt.day(new Date().toISOString())}</span>
        <h1 className="font-display text-display-sm text-ivory">
          {t('account.greeting', { name: user?.name.split(' ')[0] ?? '' })}
        </h1>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile
          label={t('staff.today.total')}
          value={query.data ? String(query.data.filter((a) => a.status !== 'cancelled').length) : '—'}
        />
        <StatTile label={t('staff.today.left')} value={query.data ? String(active.length) : '—'} />
        <StatTile
          label={t('status.completed')}
          value={query.data ? String(query.data.filter((a) => a.status === 'completed').length) : '—'}
        />
      </div>
      <Panel title={t('dashboard.nav.today')}>
        <QueryState
          query={query}
          skeleton={skeleton}
          children={(items) => (
            <AppointmentList items={items} empty={{ title: t('staff.today.emptyTitle'), text: t('staff.today.emptyText') }} />
          )}
        />
      </Panel>
    </PageStack>
  );
}

export function BarberUpcomingPage() {
  const { t } = useI18n();
  const bt = useBusinessTime();
  const today = todayIn(bt.timeZone);
  const query = useBarberAppointments(today, addDays(today, 30));
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.upcoming')}</h1>
      <QueryState
        query={query}
        skeleton={skeleton}
        children={(items) => {
          const active = items.filter(
            (a) => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.end) > new Date(),
          );
          const byDay = new Map<string, AppointmentDTO[]>();
          for (const a of active) byDay.set(a.localDate, [...(byDay.get(a.localDate) ?? []), a]);
          if (!active.length)
            return (
              <EmptyState
                icon={<CalendarClock />}
                title={t('staff.upcoming.emptyTitle')}
                description={t('staff.upcoming.emptyText')}
              />
            );
          return (
            <div className="flex flex-col gap-8">
              {[...byDay.entries()].map(([day, list]) => (
                <section key={day} className="flex flex-col gap-4">
                  <h2 className="eyebrow">{bt.day(list[0]!.start)}</h2>
                  <AppointmentList items={list} empty={{ title: '', text: '' }} />
                </section>
              ))}
            </div>
          );
        }}
      />
    </PageStack>
  );
}

/** Week view: one column per day on desktop, one stacked list per day on phones. */
export function BarberCalendarPage() {
  const { t, formatDate } = useI18n();
  const bt = useBusinessTime();
  const today = todayIn(bt.timeZone);
  const [monday, setMonday] = useState(() => weekStart(today));
  const sunday = addDays(monday, 6);
  const query = useBarberAppointments(monday, sunday);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const label = `${formatDate(dayToDate(monday), { day: 'numeric', month: 'short' })} – ${formatDate(dayToDate(sunday), { day: 'numeric', month: 'short', year: 'numeric' })}`;
  return (
    <PageStack>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.calendar')}</h1>
        <div className="flex items-center gap-2">
          <IconButton label={t('a11y.previous')} icon={<ChevronLeft />} onClick={() => setMonday(addDays(monday, -7))} />
          <span className="min-w-44 text-center text-[0.9rem] text-ivory tabular" aria-live="polite">
            {label}
          </span>
          <IconButton label={t('a11y.next')} icon={<ChevronRight />} onClick={() => setMonday(addDays(monday, 7))} />
          <Button size="sm" variant="ghost" onClick={() => setMonday(weekStart(today))} disabled={monday === weekStart(today)}>
            {t('common.today')}
          </Button>
        </div>
      </div>
      <QueryState
        query={query}
        skeleton={<Skeleton className="h-96 w-full rounded-md" />}
        children={(items) => (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {days.map((day) => {
              const list = items.filter((a) => a.localDate === day && a.status !== 'cancelled');
              return (
                <section
                  key={day}
                  aria-label={formatDate(dayToDate(day), { weekday: 'long', day: 'numeric', month: 'long' })}
                  className={cn(
                    'flex min-h-32 flex-col gap-2 rounded-md border bg-noir-surface/60 p-3',
                    day === today ? 'border-gold/50' : 'border-line-soft',
                  )}
                >
                  <h2
                    className={cn(
                      'text-[0.7rem] font-semibold tracking-[0.16em] uppercase',
                      day === today ? 'text-gold' : 'text-muted',
                    )}
                  >
                    {formatDate(dayToDate(day), { weekday: 'short', day: 'numeric' })}
                  </h2>
                  {list.length === 0 ? (
                    <span className="text-[0.8rem] text-faint">—</span>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {list.map((a) => (
                        <li
                          key={a.id}
                          className="flex flex-col gap-1 rounded-sm border border-line-soft bg-noir-bg/60 p-2 text-[0.8rem]"
                        >
                          <span className="text-ivory tabular">
                            {bt.time(a.start)}–{bt.time(a.end)}
                          </span>
                          <span className="truncate text-muted">{a.customer?.name}</span>
                          <StatusBadge status={a.status} className="max-w-full self-start truncate" />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}
      />
    </PageStack>
  );
}

export function BarberSchedulePage() {
  const { t } = useI18n();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.schedule')}</h1>
      <ScheduleEditor base="/barber" />
    </PageStack>
  );
}

export function BarberBlockedPage() {
  const { t } = useI18n();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.blockedTime')}</h1>
      <BlockedTimeManager base="/barber" />
    </PageStack>
  );
}

export function BarberCustomersPage() {
  const { t, formatDate } = useI18n();
  const query = useBarberCustomers();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.customers')}</h1>
      <p className="text-[0.9rem] text-muted">{t('staff.customers.privacy')}</p>
      <QueryState
        query={query}
        skeleton={skeleton}
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState icon={<Users />} title={t('staff.customers.emptyTitle')} description={t('staff.customers.emptyText')} />
        }
        children={(rows) => (
          <ResponsiveTable
            caption={t('dashboard.nav.customers')}
            rows={rows}
            getRowId={(r) => r.id}
            columns={[
              { key: 'name', header: t('form.name'), cell: (r) => r.name, primary: true },
              {
                key: 'phone',
                header: t('form.phone'),
                cell: (r) =>
                  r.phone ? (
                    <a href={`tel:${r.phone}`} className="text-gold-light link-underline">
                      {r.phone}
                    </a>
                  ) : (
                    '—'
                  ),
              },
              { key: 'visits', header: t('staff.customers.visits'), cell: (r) => r.visits, align: 'right' },
              {
                key: 'last',
                header: t('staff.customers.lastVisit'),
                cell: (r) => (r.lastVisit ? formatDate(r.lastVisit, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'),
              },
            ]}
          />
        )}
      />
    </PageStack>
  );
}

export function BarberStatsPage() {
  const { t } = useI18n();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.stats')}</h1>
      <StatsPanel base="/barber" />
    </PageStack>
  );
}

/** The portrait comes from the public barber profile, the same photo customers see. */
function BarberPortrait({ slug }: { slug: string }) {
  const { data } = useBarber(slug);
  if (!data?.photo) return null;
  return (
    <div className="flex flex-col gap-2 self-start">
      <Picture asset={data.photo} sizes="192px" className="aspect-[4/5] w-48 rounded-md border border-line-soft" />
      <ImageCredit asset={data.photo} />
    </div>
  );
}

export function BarberProfilePage() {
  const { t, l } = useI18n();
  const { user } = useSession();
  const query = useBarberProfile();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.profile')}</h1>
      <QueryState
        query={query}
        skeleton={skeleton}
        children={(b) => (
          <Panel>
            <BarberPortrait slug={b.slug} />
            <dl className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <dt className="eyebrow text-muted">{t('form.name')}</dt>
                <dd className="text-ivory">{b.fullName}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="eyebrow text-muted">{t('staff.profile.title')}</dt>
                <dd className="text-ivory">{l(b.title)}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="eyebrow text-muted">{t('form.email')}</dt>
                <dd className="text-ivory">{user?.email}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="eyebrow text-muted">{t('staff.stats.rating')}</dt>
                <dd className="text-ivory">
                  {b.rating !== null ? `${b.rating.toFixed(1)} · ${t('common.reviewsCount', { count: b.ratingCount })}` : '—'}
                </dd>
              </div>
            </dl>
            <p className="text-[0.85rem] text-muted">{t('staff.profile.managed')}</p>
            {b.isActive && (
              <Link to={`/barbers/${b.slug}`} className="self-start text-gold-light link-underline">
                {t('staff.profile.public')}
              </Link>
            )}
          </Panel>
        )}
      />
    </PageStack>
  );
}
