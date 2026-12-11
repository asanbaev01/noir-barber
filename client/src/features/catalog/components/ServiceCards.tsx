import { ArrowUpRight, Clock } from 'lucide-react';
import { Link } from 'react-router';
import type { ServiceDTO } from '@noir/shared';
import { Monogram } from '@/components/brand/Logo';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { bookingHref } from '@/features/booking/url';

/** Image-led card for the homepage "featured services" block. */
export function ServiceCard({ service, className }: { service: ServiceDTO; className?: string }) {
  const { t, l, formatPrice } = useI18n();
  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-md border border-line-soft bg-noir-surface transition-[border-color,transform] duration-500 ease-(--ease-luxe) hover:-translate-y-1 hover:border-line-strong',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        {service.image ? (
          <Picture
            asset={service.image}
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
            className="size-full"
            fallback={<ServicePhotoFallback />}
            imgClassName="transition-transform duration-[1.4s] ease-(--ease-luxe) group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid size-full place-items-center bg-noir-elevated">
            <Monogram className="size-20 opacity-40" />
          </div>
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-noir-surface via-transparent to-transparent" />
        <span className="absolute top-4 left-4 rounded-xs border border-white/10 bg-noir-bg/70 px-2.5 py-1 text-[0.62rem] font-semibold tracking-[0.18em] text-gold-light uppercase backdrop-blur">
          {l(service.category.name)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-[1.7rem] leading-tight text-ivory">{l(service.name)}</h3>
          <p className="shrink-0 pt-1.5 font-semibold text-gold-light tabular">{formatPrice(service.price, service.currency)}</p>
        </div>
        <p className="line-clamp-3 text-[0.92rem] leading-relaxed text-muted">{l(service.description)}</p>
        <div className="mt-auto flex items-center justify-between border-t border-line-soft pt-4">
          <span className="flex items-center gap-2 text-[0.8rem] text-ivory/70">
            <Clock aria-hidden className="size-3.5 text-gold" />
            {t('common.minutes', { count: service.durationMin })}
          </span>
          <Link
            to={bookingHref({ service: service.slug })}
            className="flex items-center gap-1.5 text-[0.7rem] font-semibold tracking-[0.18em] text-gold uppercase transition-colors after:absolute after:inset-0 hover:text-gold-light"
          >
            {t('actions.bookShort')}
            <span className="sr-only">: {l(service.name)}</span>
            <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** NOIR monogram on an elevated panel: shown when a service has no photo or its photo fails to load. */
function ServicePhotoFallback() {
  return (
    <div aria-hidden className="absolute inset-0 grid place-items-center bg-noir-elevated">
      <Monogram className="size-14 opacity-40" />
    </div>
  );
}

/** Editorial "menu" row for the Services page: photo (when there is one) · name · leader dots · price. */
export function ServiceRow({ service }: { service: ServiceDTO }) {
  const { t, l, formatPrice } = useI18n();
  const { image } = service;
  return (
    <li
      className={cn(
        'group grid gap-x-8 gap-y-3 border-b border-line-soft py-7',
        image ? 'md:grid-cols-[13rem_1fr_auto]' : 'md:grid-cols-[1fr_auto]',
      )}
    >
      {image && (
        <figure className="flex flex-col gap-2">
          <Picture
            asset={image}
            sizes="(min-width: 768px) 13rem, 100vw"
            fallback={<ServicePhotoFallback />}
            className="aspect-[16/10] w-full rounded-md border border-line-soft md:aspect-[4/3]"
            imgClassName="transition-transform duration-[1.4s] ease-(--ease-luxe) group-hover:scale-[1.04]"
          />
          <figcaption>
            <ImageCredit asset={image} />
          </figcaption>
        </figure>
      )}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline gap-4">
          <h3 className="font-display text-[1.65rem] leading-tight text-ivory">{l(service.name)}</h3>
          <span aria-hidden className="mb-1.5 hidden flex-1 border-b border-dotted border-line md:block" />
        </div>
        <p className="max-w-2xl text-[0.94rem] leading-relaxed text-muted">{l(service.description)}</p>
        <span className="flex items-center gap-2 text-[0.8rem] text-ivory/70">
          <Clock aria-hidden className="size-3.5 text-gold" />
          {t('common.minutes', { count: service.durationMin })}
        </span>
      </div>
      <div className="flex items-center justify-between gap-6 md:flex-col md:items-end md:justify-start">
        <p className="font-display text-[1.65rem] leading-tight text-gold-light tabular">
          {formatPrice(service.price, service.currency)}
        </p>
        <Link
          to={bookingHref({ service: service.slug })}
          className="flex items-center gap-1.5 rounded-xs border border-line px-4 py-2.5 text-[0.68rem] font-semibold tracking-[0.18em] text-gold uppercase transition-colors hover:border-gold hover:bg-gold/8 hover:text-gold-light"
        >
          {t('actions.bookShort')}
          <span className="sr-only">: {l(service.name)}</span>
          <ArrowUpRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </li>
  );
}

export function ServiceCardsSkeleton({ count = 3 }: { count?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t('a11y.loading')} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-md border border-line-soft bg-noir-surface">
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="flex flex-col gap-4 p-6">
            <Skeleton className="h-7 w-2/3" />
            <SkeletonText lines={2} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ServiceRowsSkeleton({ count = 5 }: { count?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t('a11y.loading')} className="flex flex-col">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-start justify-between gap-8 border-b border-line-soft py-7">
          <div className="flex flex-1 flex-col gap-3">
            <Skeleton className="h-7 w-1/2" />
            <SkeletonText lines={2} className="max-w-xl" />
          </div>
          <Skeleton className="h-7 w-24" />
        </div>
      ))}
    </div>
  );
}
