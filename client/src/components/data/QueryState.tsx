import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { CloudOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, type HeadingTag } from '@/components/ui/States';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { isUnavailable } from '@/services/http';

interface QueryStateProps<T> {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'isPending' | 'isError' | 'refetch' | 'isFetching'>;
  /** Shown while the first request is in flight. */
  skeleton: ReactNode;
  /** Decides whether a successful response has nothing to show. */
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
  compact?: boolean;
  headingAs?: HeadingTag;
  className?: string;
}

/**
 * One place for the four states every data-driven block must have: loading, error, empty and data.
 * When the API is unreachable (e.g. before the backend is deployed) the visitor is told exactly that,
 * instead of seeing invented content.
 */
export function QueryState<T>({
  query,
  skeleton,
  isEmpty,
  empty,
  children,
  compact,
  headingAs = 'h3',
  className,
}: QueryStateProps<T>) {
  if (query.isPending) return <>{skeleton}</>;
  if (query.isError) {
    return (
      <QueryError
        error={query.error}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
        compact={compact}
        headingAs={headingAs}
        className={className}
      />
    );
  }
  const data = query.data as T;
  if (isEmpty?.(data)) return <>{empty ?? <EmptyState compact={compact} headingAs={headingAs} className={className} />}</>;
  return <>{children(data)}</>;
}

export function QueryError({
  error,
  onRetry,
  retrying,
  compact,
  headingAs = 'h3',
  className,
}: {
  error: unknown;
  onRetry: () => void;
  retrying?: boolean;
  compact?: boolean;
  headingAs?: HeadingTag;
  className?: string;
}) {
  const { t } = useI18n();
  if (!isUnavailable(error)) {
    return <ErrorState onRetry={onRetry} headingAs={headingAs} className={className} />;
  }
  const Heading = headingAs;
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center gap-5 rounded-md border border-dashed border-line text-center',
        compact ? 'px-6 py-10' : 'px-6 py-14 md:py-20',
        className,
      )}
    >
      <div aria-hidden className="grid size-14 place-items-center rounded-full border border-line text-gold">
        <CloudOff className="size-5 stroke-[1.4]" />
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <Heading className="font-display text-2xl text-ivory md:text-[1.75rem]">{t('states.unavailableTitle')}</Heading>
        <p className="text-[0.92rem] text-muted">{t('states.unavailableDescription')}</p>
      </div>
      <Button variant="secondary" size="sm" onClick={onRetry} loading={retrying}>
        {t('actions.retry')}
      </Button>
    </div>
  );
}
