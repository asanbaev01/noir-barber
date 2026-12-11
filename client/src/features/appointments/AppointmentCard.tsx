import type { ReactNode } from 'react';
import { CalendarDays, Clock, Scissors, UserRound, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { DEFAULT_TIMEZONE, type AppointmentDTO } from '@noir/shared';
import { StatusBadge } from '@/components/ui/Badge';
import { useSettings } from '@/features/catalog/api';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

/** Times are always shown in the business timezone, whatever the device's zone is. */
export function useBusinessTime() {
  const { formatDate } = useI18n();
  const settings = useSettings();
  const timeZone = settings.data?.timezone ?? DEFAULT_TIMEZONE;
  return {
    timeZone,
    day: (iso: string) => formatDate(iso, { weekday: 'short', day: 'numeric', month: 'long', timeZone }),
    time: (iso: string) => formatDate(iso, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }),
  };
}

export function AppointmentCard({
  appointment: a,
  to,
  showCustomer,
  actions,
  className,
}: {
  appointment: AppointmentDTO;
  to?: string;
  showCustomer?: boolean;
  actions?: ReactNode;
  className?: string;
}) {
  const { t, l, formatPrice } = useI18n();
  const bt = useBusinessTime();
  const title = <span className="font-display text-[1.45rem] leading-tight text-ivory">{l(a.service.name)}</span>;
  return (
    <article className={cn('flex flex-col gap-4 rounded-md border border-line-soft bg-noir-surface p-5 md:p-6', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        {to ? (
          <Link to={to} className="hover:text-gold-light link-underline">
            {title}
          </Link>
        ) : (
          title
        )}
        <StatusBadge status={a.status} />
      </div>
      <dl className="grid gap-3 text-[0.9rem] sm:grid-cols-2">
        <Row icon={<CalendarDays />} label={t('appointments.date')}>
          {bt.day(a.start)}
        </Row>
        <Row icon={<Clock />} label={t('appointments.time')}>
          {bt.time(a.start)}–{bt.time(a.end)}
        </Row>
        <Row icon={<Scissors />} label={t('booking.steps.barber')}>
          {a.barber.fullName}
        </Row>
        {showCustomer && a.customer ? (
          <Row icon={<UserRound />} label={t('appointments.customer')}>
            {a.customer.name}
            {a.customer.phone && (
              <>
                {' · '}
                <a href={`tel:${a.customer.phone}`} className="text-gold-light link-underline">
                  {a.customer.phone}
                </a>
              </>
            )}
          </Row>
        ) : (
          <Row icon={<Wallet />} label={t('appointments.price')}>
            {formatPrice(a.service.price, a.service.currency)}
          </Row>
        )}
      </dl>
      {a.notes && <p className="border-t border-line-soft pt-3 text-[0.85rem] text-muted">“{a.notes}”</p>}
      {actions && <div className="flex flex-wrap gap-3 border-t border-line-soft pt-4">{actions}</div>}
    </article>
  );
}

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="relative flex flex-col pl-7">
      <dt className="text-[0.66rem] font-semibold tracking-[0.18em] text-muted uppercase">
        <span
          aria-hidden
          className="absolute top-0.5 left-0 grid size-4 place-items-center text-gold [&>svg]:size-4 [&>svg]:stroke-[1.4]"
        >
          {icon}
        </span>
        {label}
      </dt>
      <dd className="text-ivory">{children}</dd>
    </div>
  );
}
