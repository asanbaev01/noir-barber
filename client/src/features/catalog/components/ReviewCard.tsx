import { Quote } from 'lucide-react';
import { Link } from 'react-router';
import type { ReviewDTO } from '@noir/shared';
import { paths } from '@/app/paths';
import { Rating } from '@/components/ui/Avatar';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

/** A verified review from a completed visit (the API returns approved reviews only). */
export function ReviewCard({
  review,
  showBarber = true,
  className,
}: {
  review: ReviewDTO;
  showBarber?: boolean;
  className?: string;
}) {
  const { t, l, formatDate } = useI18n();
  return (
    <figure className={cn('flex h-full flex-col gap-6 rounded-md border border-line-soft bg-noir-surface p-7 md:p-8', className)}>
      <div className="flex items-center justify-between">
        <Rating value={review.rating} size="sm" />
        <Quote aria-hidden className="size-6 text-gold/40" />
      </div>
      <blockquote className="flex-1 font-display text-[1.3rem] leading-snug text-ivory/90 italic">“{review.comment}”</blockquote>
      <figcaption className="flex flex-col gap-1 border-t border-line-soft pt-5 text-[0.82rem]">
        <span className="font-semibold text-ivory">{review.authorName}</span>
        <span className="text-muted">
          {showBarber && (
            <>
              {t('reviews.barberLabel')}{' '}
              <Link to={paths.barber(review.barber.slug)} className="text-gold-light link-underline">
                {review.barber.fullName}
              </Link>
              {' · '}
            </>
          )}
          {review.serviceName && <>{l(review.serviceName)} · </>}
          <time dateTime={review.createdAt}>
            {formatDate(review.createdAt, { day: 'numeric', month: 'long', year: 'numeric' })}
          </time>
        </span>
      </figcaption>
    </figure>
  );
}

export function ReviewCardsSkeleton({ count = 3 }: { count?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t('a11y.loading')} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-6 rounded-md border border-line-soft bg-noir-surface p-8">
          <Skeleton className="h-3 w-24" />
          <SkeletonText lines={4} />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}
