import { useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarX2, Clock, LogIn, Scissors, UserRound, Users } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import type { BarberDTO, PublicSettingsDTO, ServiceDTO } from '@noir/shared';
import { paths } from '@/app/paths';
import { Monogram } from '@/components/brand/Logo';
import { QueryError, QueryState } from '@/components/data/QueryState';
import { PageHero } from '@/components/layout/PageHero';
import { Picture } from '@/components/media/Picture';
import { Reveal } from '@/components/motion/Reveal';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ChipGroup } from '@/components/ui/ChipGroup';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import { slotsQuery, useBarbers, useServices, useSettings } from '@/features/catalog/api';
import { BarberRating } from '@/features/catalog/components/BarberCard';
import { ServiceRowsSkeleton } from '@/features/catalog/components/ServiceCards';
import { BookingStepper } from '@/features/booking/BookingSteps';
import {
  ANY_BARBER,
  BOOKING_STEPS,
  choose,
  currentStep,
  readSelection,
  toSearch,
  type BookingSelection,
  type BookingStep,
} from '@/features/booking/url';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { dayToDate, upcomingDays, weekdayOf } from '@/utils/businessDate';

/** How many days the date strip shows at most (the server's maxAdvanceDays can be shorter). */
const MAX_STRIP_DAYS = 21;

export default function BookingPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const selection = readSelection(params);
  const step = currentStep(selection);
  const services = useServices();
  const barbers = useBarbers();
  const settings = useSettings();

  const service = services.data?.data.find((s) => s.slug === selection.service);
  const barber = selection.barber === ANY_BARBER ? null : barbers.data?.data.find((b) => b.slug === selection.barber);

  const update = (patch: BookingSelection) => {
    setParams(new URLSearchParams(toSearch(choose(selection, patch))), { preventScrollReset: true });
    document.getElementById('booking-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const goTo = (target: BookingStep) => {
    const keep: Record<BookingStep, BookingSelection> = {
      service: {},
      barber: { service: selection.service },
      date: { service: selection.service, barber: selection.barber },
      confirm: selection,
    };
    setParams(new URLSearchParams(toSearch(keep[target])), { preventScrollReset: true });
  };

  return (
    <>
      <PageHero
        compact
        title={t('pages.booking.title')}
        accent={t('pages.booking.accent')}
        description={t('pages.booking.description')}
      >
        <BookingStepper current={step} onSelect={goTo} />
      </PageHero>

      <section id="booking-panel" aria-label={t('pages.booking.title')} className="container-noir scroll-mt-24 py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-8">
            {step === 'service' && (
              <ServiceStep query={services} selected={selection.service} onSelect={(slug) => update({ service: slug })} />
            )}
            {step === 'barber' && (
              <BarberStep
                query={barbers}
                service={service}
                selected={selection.barber}
                onSelect={(slug) => update({ barber: slug })}
                onBack={() => goTo('service')}
              />
            )}
            {step === 'date' && (
              <QueryState
                query={settings}
                headingAs="h2"
                skeleton={<Skeleton className="h-64 w-full rounded-md" />}
                children={(s) => (
                  <DateTimeStep
                    settings={s}
                    service={service}
                    barberId={selection.barber === ANY_BARBER ? ANY_BARBER : barber?.id}
                    selection={selection}
                    onSelect={update}
                    onBack={() => goTo('barber')}
                  />
                )}
              />
            )}
            {step === 'confirm' && <ConfirmStep selection={selection} onBack={() => goTo('date')} />}
          </div>
          <aside className="lg:col-span-4">
            <BookingSummary selection={selection} service={service} barber={barber} timezone={settings.data?.timezone} />
          </aside>
        </div>
      </section>
      <MobileBookingBar step={step} service={service} />
    </>
  );
}

function StepHeading({ title, onBack }: { title: string; onBack?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="mb-8 flex flex-col gap-4">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 self-start text-[0.7rem] font-semibold tracking-[0.2em] text-muted uppercase hover:text-ivory"
        >
          <ArrowLeft aria-hidden className="size-3.5" />
          {t('actions.back')}
        </button>
      )}
      <h2 className="font-display text-display-sm text-ivory">{title}</h2>
    </div>
  );
}

/** Step 1 · Service */
function ServiceStep({
  query,
  selected,
  onSelect,
}: {
  query: ReturnType<typeof useServices>;
  selected?: string;
  onSelect: (slug: string) => void;
}) {
  const { t, l, formatPrice } = useI18n();
  return (
    <Reveal>
      <StepHeading title={t('booking.service.title')} />
      <QueryState
        query={query}
        skeleton={<ServiceRowsSkeleton count={4} />}
        isEmpty={(d) => d.data.length === 0}
        children={(d) => (
          <ul className="flex flex-col gap-3">
            {d.data.map((s) => (
              <li key={s.id}>
                <OptionButton selected={selected === s.slug} onClick={() => onSelect(s.slug)}>
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-gold"
                  >
                    <Scissors className="size-4 stroke-[1.4]" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-display text-[1.35rem] leading-tight text-ivory">{l(s.name)}</span>
                    <span className="flex items-center gap-2 text-[0.8rem] text-muted">
                      <Clock aria-hidden className="size-3.5 text-gold" />
                      {t('common.minutes', { count: s.durationMin })} · {l(s.category.name)}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold text-gold-light tabular">{formatPrice(s.price, s.currency)}</span>
                </OptionButton>
              </li>
            ))}
          </ul>
        )}
      />
    </Reveal>
  );
}

/** Step 2 · Barber (only barbers who perform the chosen service, or "any available"). */
function BarberStep({
  query,
  service,
  selected,
  onSelect,
  onBack,
}: {
  query: ReturnType<typeof useBarbers>;
  service?: ServiceDTO;
  selected?: string;
  onSelect: (slug: string) => void;
  onBack: () => void;
}) {
  const { t, l } = useI18n();
  return (
    <Reveal>
      <StepHeading title={t('booking.barber.title')} onBack={onBack} />
      <QueryState
        query={query}
        skeleton={<ServiceRowsSkeleton count={3} />}
        children={(d) => {
          const eligible = service ? d.data.filter((b) => b.serviceIds.includes(service.id)) : [];
          if (!service || eligible.length === 0) {
            return (
              <EmptyState
                compact
                icon={<Users />}
                headingAs="h3"
                title={t('booking.barber.noneTitle')}
                description={t('booking.barber.noneText')}
                action={
                  <Button variant="secondary" onClick={onBack}>
                    {t('booking.barber.otherService')}
                  </Button>
                }
              />
            );
          }
          return (
            <ul className="grid gap-3 sm:grid-cols-2">
              {eligible.length > 1 && (
                <li className="sm:col-span-2">
                  <OptionButton selected={selected === ANY_BARBER} onClick={() => onSelect(ANY_BARBER)}>
                    <span
                      aria-hidden
                      className="grid size-14 shrink-0 place-items-center rounded-full border border-dashed border-gold/50 text-gold"
                    >
                      <Users className="size-5 stroke-[1.4]" />
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="font-display text-[1.35rem] text-ivory">{t('booking.barber.any')}</span>
                      <span className="text-[0.82rem] text-muted">{t('booking.barber.anyText')}</span>
                    </span>
                  </OptionButton>
                </li>
              )}
              {eligible.map((b) => (
                <li key={b.id}>
                  <OptionButton selected={selected === b.slug} onClick={() => onSelect(b.slug)}>
                    <BarberThumb barber={b} />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="font-display text-[1.35rem] leading-tight text-ivory">{b.fullName}</span>
                      <span className="text-[0.8rem] text-muted">{l(b.title)}</span>
                      <BarberRating barber={b} />
                    </span>
                  </OptionButton>
                </li>
              ))}
            </ul>
          );
        }}
      />
    </Reveal>
  );
}

function BarberThumb({ barber }: { barber: BarberDTO }) {
  return barber.photo ? (
    <Picture asset={barber.photo} decorative sizes="56px" className="size-14 shrink-0 rounded-full border border-line" />
  ) : (
    <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full border border-line bg-noir-elevated">
      <Monogram className="size-8 opacity-50" />
    </span>
  );
}

/** Step 3 · Date and time. Days come from the business calendar; slots always come from the server. */
function DateTimeStep({
  settings,
  service,
  barberId,
  selection,
  onSelect,
  onBack,
}: {
  settings: PublicSettingsDTO;
  service?: ServiceDTO;
  barberId?: string;
  selection: BookingSelection;
  onSelect: (patch: BookingSelection) => void;
  onBack: () => void;
}) {
  const { t, formatDate } = useI18n();
  const openDays = new Set(settings.workingHours.filter((d) => d.isOpen).map((d) => d.dayOfWeek));
  const days = useMemo(
    () => upcomingDays(settings.timezone, Math.min(settings.booking.maxAdvanceDays, MAX_STRIP_DAYS)),
    [settings.timezone, settings.booking.maxAdvanceDays],
  );

  const dayOptions = days.map((day) => {
    const date = dayToDate(day);
    return {
      value: day,
      label: formatDate(date, { day: 'numeric' }),
      caption: formatDate(date, { weekday: 'short' }),
      ariaLabel: formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }),
      disabled: !openDays.has(weekdayOf(day)),
    };
  });

  return (
    <Reveal>
      <StepHeading title={t('booking.date.title')} onBack={onBack} />
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-4">
          <h3 className="eyebrow text-muted">{t('booking.date.day')}</h3>
          <ChipGroup
            label={t('booking.date.day')}
            size="lg"
            options={dayOptions}
            value={selection.date ?? null}
            onChange={(date) => onSelect({ date })}
          />
        </div>
        <div className="flex flex-col gap-4">
          <h3 className="eyebrow text-muted">{t('booking.date.time')}</h3>
          {!selection.date ? (
            <p className="rounded-md border border-dashed border-line px-6 py-10 text-center text-[0.92rem] text-muted">
              {t('booking.date.pickDay')}
            </p>
          ) : service && barberId ? (
            <TimeSlots
              date={selection.date}
              serviceId={service.id}
              barberId={barberId}
              selected={selection.time}
              onSelect={(time) => onSelect({ time })}
            />
          ) : (
            <Skeleton className="h-40 w-full rounded-md" />
          )}
        </div>
      </div>
    </Reveal>
  );
}

function TimeSlots({
  date,
  serviceId,
  barberId,
  selected,
  onSelect,
}: {
  date: string;
  serviceId: string;
  barberId: string;
  selected?: string;
  onSelect: (time: string) => void;
}) {
  const { t } = useI18n();
  const query = useQuery(slotsQuery({ barberId, serviceId, date }));

  if (query.isPending) {
    return (
      <div role="status" aria-label={t('a11y.loading')} className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-11 rounded-sm" />
        ))}
      </div>
    );
  }
  if (query.isError)
    return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} compact />;

  const { slots, reason } = query.data;
  if (slots.length === 0 || slots.every((s) => !s.available)) {
    const key = reason ?? 'fully_booked';
    return (
      <EmptyState
        compact
        icon={<CalendarX2 />}
        headingAs="h4"
        title={t(`booking.date.reasons.${key}.title`)}
        description={t(`booking.date.reasons.${key}.text`)}
      />
    );
  }
  return (
    <ChipGroup
      label={t('booking.date.time')}
      layout="grid"
      options={slots.map((s) => ({ value: s.start, label: s.label, disabled: !s.available }))}
      value={selected ?? null}
      onChange={onSelect}
    />
  );
}

/** Step 4 · Confirm. Creating the appointment needs an account (Phase 5) and the booking engine (Phase 6). */
function ConfirmStep({ selection, onBack }: { selection: BookingSelection; onBack: () => void }) {
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const next = encodeURIComponent(`${location.pathname}${location.search}`);
  return (
    <Reveal>
      <StepHeading title={t('booking.confirm.title')} onBack={onBack} />
      <div className="flex flex-col gap-6 rounded-md border border-line bg-noir-surface p-7 md:p-9">
        <span aria-hidden className="grid size-12 place-items-center rounded-full border border-line text-gold">
          <LogIn className="size-5 stroke-[1.4]" />
        </span>
        <div className="flex flex-col gap-2">
          <h3 className="font-display text-[1.75rem] text-ivory">{t('booking.confirm.signInTitle')}</h3>
          <p className="max-w-lg text-[0.95rem] leading-relaxed text-muted">{t('booking.confirm.signInText')}</p>
        </div>
        <div className="flex flex-col gap-3 xs:flex-row">
          <Button onClick={() => void navigate(`${paths.login}?next=${next}`)}>{t('actions.signIn')}</Button>
          <ButtonLink to={`${paths.register}?next=${next}`} variant="secondary">
            {t('nav.register')}
          </ButtonLink>
        </div>
        <p className="border-t border-line-soft pt-5 text-[0.8rem] text-muted">{t('booking.confirm.keepNote')}</p>
      </div>
      {selection.service && (
        <p className="mt-6 text-[0.8rem] text-faint">
          <Link to={paths.services} className="link-underline hover:text-ivory">
            {t('booking.confirm.browse')}
          </Link>
        </p>
      )}
    </Reveal>
  );
}

function BookingSummary({
  selection,
  service,
  barber,
  timezone,
}: {
  selection: BookingSelection;
  service?: ServiceDTO;
  barber?: BarberDTO | null;
  timezone?: string;
}) {
  const { t, l, formatPrice, formatDate } = useI18n();
  const rows = [
    { icon: Scissors, label: t('booking.steps.service'), value: service ? l(service.name) : null },
    {
      icon: UserRound,
      label: t('booking.steps.barber'),
      value: selection.barber === ANY_BARBER ? t('booking.barber.any') : (barber?.fullName ?? null),
    },
    {
      icon: Clock,
      label: t('booking.steps.date'),
      value:
        selection.date && selection.time
          ? `${formatDate(dayToDate(selection.date), { weekday: 'short', day: 'numeric', month: 'long' })}, ${formatDate(
              selection.time,
              {
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23',
                ...(timezone ? { timeZone: timezone } : {}),
              },
            )}`
          : selection.date
            ? formatDate(dayToDate(selection.date), { weekday: 'short', day: 'numeric', month: 'long' })
            : null,
    },
  ];
  return (
    <div className="flex flex-col gap-6 rounded-md border border-line-soft bg-noir-surface p-7 lg:sticky lg:top-28">
      <h2 className="eyebrow">{t('booking.summary.title')}</h2>
      <dl className="flex flex-col gap-5">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="relative flex flex-col gap-0.5 pl-8">
            <dt className="text-[0.72rem] font-semibold tracking-[0.16em] text-muted uppercase">
              <Icon aria-hidden className={cn('absolute top-0.5 left-0 size-4', value ? 'text-gold' : 'text-faint')} />
              {label}
            </dt>
            <dd className={cn('text-[0.95rem]', value ? 'text-ivory' : 'text-faint')}>
              {value ?? t('booking.summary.notChosen')}
            </dd>
          </div>
        ))}
      </dl>
      {service && (
        <div className="flex items-end justify-between border-t border-line-soft pt-5">
          <span className="text-[0.85rem] text-muted">{t('common.minutes', { count: service.durationMin })}</span>
          <span className="font-display text-3xl text-gold-light tabular">{formatPrice(service.price, service.currency)}</span>
        </div>
      )}
      <p className="text-[0.78rem] leading-relaxed text-muted">{t('booking.summary.note')}</p>
    </div>
  );
}

function OptionButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-5 rounded-md border p-5 text-left transition-[border-color,background-color] duration-300',
        selected ? 'border-gold bg-gold/8' : 'border-line-soft bg-noir-surface hover:border-line-strong hover:bg-noir-elevated',
      )}
    >
      {children}
    </button>
  );
}

/** Sticky bottom bar on small screens (plan §4.5): keeps the choice and price in view; on the last step it carries the CTA. */
function MobileBookingBar({ step, service }: { step: BookingStep; service?: ServiceDTO }) {
  const { t, l, formatPrice } = useI18n();
  const location = useLocation();
  if (!service) return null;
  const next = encodeURIComponent(`${location.pathname}${location.search}`);
  return (
    <div className="sticky bottom-0 z-30 border-t border-line bg-noir-bg/95 backdrop-blur-md lg:hidden">
      <div className="container-noir flex items-center justify-between gap-4 py-3">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-[0.9rem] text-ivory">{l(service.name)}</span>
          <span className="text-[0.78rem] text-muted tabular">
            {formatPrice(service.price, service.currency)} · {t('common.minutes', { count: service.durationMin })}
          </span>
        </div>
        {step === 'confirm' ? (
          <ButtonLink to={`${paths.login}?next=${next}`} size="sm">
            {t('actions.signIn')}
          </ButtonLink>
        ) : (
          <span className="shrink-0 text-[0.7rem] font-semibold tracking-[0.16em] text-gold uppercase">
            {BOOKING_STEPS.indexOf(step) + 1}/{BOOKING_STEPS.length}
          </span>
        )}
      </div>
    </div>
  );
}
