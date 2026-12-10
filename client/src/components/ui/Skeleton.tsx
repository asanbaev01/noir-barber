import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton rounded-xs', className)} />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden className={cn('flex flex-col gap-2.5', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-3', i === lines - 1 ? 'w-3/5' : 'w-full')} />
      ))}
    </div>
  );
}

/** Loading placeholder for card grids (services, barbers, gallery). Announces "loading" once. */
export function SkeletonCardGrid({ count = 3, className }: { count?: number; className?: string }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t('a11y.loading')} className={cn('grid gap-6 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-5 rounded-md border border-line-soft bg-noir-surface p-4">
          <Skeleton className="aspect-[4/5] w-full rounded-sm" />
          <Skeleton className="h-6 w-2/3" />
          <SkeletonText lines={2} />
        </div>
      ))}
    </div>
  );
}
