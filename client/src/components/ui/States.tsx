import type { ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { Button } from './Button';

export type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4';

interface EmptyStateProps {
  icon?: ReactNode;
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
  /** Heading level; pick the one that fits the page outline. */
  headingAs?: HeadingTag;
}

/** Ornamental empty state: concentric gold rings around an icon. */
export function EmptyState({ icon, title, description, action, className, compact, headingAs: Heading = 'h2' }: EmptyStateProps) {
  const { t } = useI18n();
  return (
    <div
      className={cn(
        'flex flex-col items-center text-center',
        compact ? 'gap-4 px-4 py-10' : 'gap-6 px-6 py-16 md:py-24',
        className,
      )}
    >
      <div aria-hidden className="relative grid size-24 place-items-center">
        <span className="absolute inset-0 rounded-full border border-line" />
        <span className="absolute inset-3 rounded-full border border-line-soft" />
        <span className="absolute inset-0 animate-[spin_24s_linear_infinite] rounded-full border-t border-gold/60 motion-reduce:animate-none" />
        <span className="text-gold [&>svg]:size-7 [&>svg]:stroke-[1.25]">{icon}</span>
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <Heading className="font-display text-display-sm text-ivory">{title ?? t('states.emptyTitle')}</Heading>
        <p className="text-muted">{description ?? t('states.emptyDescription')}</p>
      </div>
      {action}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
  headingAs?: HeadingTag;
}

export function ErrorState({ title, description, onRetry, className, headingAs: Heading = 'h2' }: ErrorStateProps) {
  const { t } = useI18n();
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-5 px-6 py-14 text-center', className)}>
      <div aria-hidden className="grid size-16 place-items-center rounded-full border border-danger/35 bg-danger/8 text-danger">
        <AlertTriangle className="size-6 stroke-[1.4]" />
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <Heading className="font-display text-display-sm text-ivory">{title ?? t('states.errorTitle')}</Heading>
        <p className="text-muted">{description ?? t('states.errorDescription')}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" leftIcon={<RotateCcw className="size-3.5" />} onClick={onRetry}>
          {t('actions.retry')}
        </Button>
      )}
    </div>
  );
}
