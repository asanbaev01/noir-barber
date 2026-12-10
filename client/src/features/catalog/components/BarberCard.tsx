import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import type { BarberDTO } from '@noir/shared';
import { paths } from '@/app/paths';
import { Monogram } from '@/components/brand/Logo';
import { Picture } from '@/components/media/Picture';
import { Rating } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

/** Portrait card. The whole card is one link to the barber's page. */
export function BarberCard({ barber, className }: { barber: BarberDTO; className?: string }) {
  const { t, l } = useI18n();
  return (
    <article className={cn('group relative flex flex-col gap-5', className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-md border border-line-soft bg-noir-surface">
        {barber.photo ? (
          <Picture
            asset={barber.photo}
            sizes="(min-width: 1024px) 24vw, (min-width: 640px) 45vw, 100vw"
            className="size-full"
            imgClassName="grayscale-[35%] transition-[transform,filter] duration-[1.4s] ease-(--ease-luxe) group-hover:scale-[1.04] group-hover:grayscale-0"
          />
        ) : (
          <div className="grid size-full place-items-center bg-noir-elevated">
            <Monogram className="size-24 opacity-40" />
          </div>
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-noir-bg/85 via-transparent to-transparent" />
        <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3">
          <span className="text-[0.66rem] font-semibold tracking-[0.2em] text-gold-light uppercase">
            {t('barbers.experience', { count: barber.experienceYears })}
          </span>
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-full border border-gold/40 text-gold transition-colors group-hover:bg-gold group-hover:text-noir-bg"
          >
            <ArrowUpRight className="size-4" />
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-[1.75rem] leading-tight text-ivory">
          <Link to={paths.barber(barber.slug)} className="after:absolute after:inset-0">
            {barber.fullName}
          </Link>
        </h3>
        <p className="text-[0.85rem] tracking-wide text-muted">{l(barber.title)}</p>
        <BarberRating barber={barber} />
      </div>
    </article>
  );
}

export function BarberRating({ barber }: { barber: Pick<BarberDTO, 'rating' | 'ratingCount'> }) {
  const { t, formatNumber } = useI18n();
  if (barber.rating === null || barber.ratingCount === 0) {
    return <p className="text-[0.8rem] text-faint">{t('barbers.noReviewsYet')}</p>;
  }
  return (
    <div className="flex items-center gap-3">
      <Rating value={barber.rating} size="sm" />
      <span className="text-[0.8rem] text-ivory/75 tabular">
        {formatNumber(barber.rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ·{' '}
        {t('common.reviewsCount', { count: barber.ratingCount })}
      </span>
    </div>
  );
}

export function BarberCardsSkeleton({ count = 4 }: { count?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t('a11y.loading')} className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-5">
          <Skeleton className="aspect-[4/5] w-full rounded-md" />
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
