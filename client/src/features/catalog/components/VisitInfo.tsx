import { ArrowUpRight, Mail, MapPin, Phone, Send } from 'lucide-react';
import type { PublicSettingsDTO } from '@noir/shared';
import { Skeleton } from '@/components/ui/Skeleton';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { todayIn, WEEK_MONDAY_FIRST } from '@/utils/businessDate';

// Any date with a known weekday works for naming days; 2026-12-07 is a Monday.
const MONDAY = Date.UTC(2026, 11, 7, 12);
const weekdayDate = (dayOfWeek: number) => new Date(MONDAY + ((dayOfWeek + 6) % 7) * 86_400_000);

/** Opening hours from the business settings, Monday first, with today highlighted. */
export function WorkingHoursList({ settings, className }: { settings: PublicSettingsDTO; className?: string }) {
  const { t, formatDate } = useI18n();
  const today = new Date(`${todayIn(settings.timezone)}T12:00:00Z`).getUTCDay();
  const byDay = new Map(settings.workingHours.map((d) => [d.dayOfWeek, d]));

  return (
    <dl className={cn('flex flex-col', className)}>
      {WEEK_MONDAY_FIRST.map((dow) => {
        const day = byDay.get(dow);
        const open = day?.isOpen && day.open && day.close;
        const isToday = dow === today;
        return (
          <div
            key={dow}
            className={cn(
              'flex items-center justify-between gap-6 border-b border-line-soft py-3.5 text-[0.95rem] last:border-b-0',
              isToday && 'text-gold-light',
            )}
          >
            <dt className="flex items-center gap-3 capitalize">
              {formatDate(weekdayDate(dow), { weekday: 'long', timeZone: 'UTC' })}
              {isToday && (
                <span className="rounded-xs border border-gold/40 px-1.5 py-0.5 text-[0.58rem] font-semibold tracking-[0.18em] uppercase">
                  {t('common.today')}
                </span>
              )}
            </dt>
            <dd className={cn('tabular', !open && 'text-muted')}>{open ? `${day.open} – ${day.close}` : t('visit.closed')}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Address, phone, email, map and messengers, all from the business settings. */
export function ContactList({ settings, className }: { settings: PublicSettingsDTO; className?: string }) {
  const { t, l } = useI18n();
  const items = [
    { icon: MapPin, label: t('visit.address'), value: l(settings.address), href: settings.mapUrl ?? undefined, external: true },
    { icon: Phone, label: t('form.phone'), value: settings.phone, href: `tel:${settings.phone.replace(/\s/g, '')}` },
    { icon: Mail, label: t('form.email'), value: settings.email, href: `mailto:${settings.email}` },
    ...(settings.socials.telegram
      ? [{ icon: Send, label: 'Telegram', value: settings.socials.telegram, href: settings.socials.telegram, external: true }]
      : []),
  ];

  return (
    <ul className={cn('flex flex-col gap-6', className)}>
      {items.map(({ icon: Icon, label, value, href, external }) => (
        <li key={label} className="flex gap-4">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-gold">
            <Icon className="size-4 stroke-[1.5]" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="eyebrow text-muted">{label}</span>
            {href ? (
              <a
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="flex items-center gap-1.5 break-words text-ivory transition-colors hover:text-gold-light"
              >
                {value}
                {external && <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-gold" />}
                {external && <span className="sr-only">({t('a11y.opensInNewTab')})</span>}
              </a>
            ) : (
              <span className="text-ivory">{value}</span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function VisitSkeleton() {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t('a11y.loading')} className="flex flex-col gap-4">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="flex justify-between border-b border-line-soft py-1.5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}
