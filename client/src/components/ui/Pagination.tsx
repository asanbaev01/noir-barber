import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { IconButton } from './IconButton';

interface PaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  className?: string;
}

/** Compact numbered pagination: 1 … 4 5 6 … 12. Hidden when there is a single page. */
export function Pagination({ page, pages, onChange, className }: PaginationProps) {
  const { t } = useI18n();
  if (pages <= 1) return null;

  const numbers = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...numbers].sort((a, b) => a - b);
  const items: (number | 'gap')[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1]! > 1) items.push('gap');
    items.push(n);
  });

  return (
    <nav aria-label={t('a11y.pagination')} className={cn('flex items-center justify-center gap-1.5', className)}>
      <IconButton
        label={t('a11y.previous')}
        icon={<ChevronLeft />}
        size="sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      />
      {items.map((item, i) =>
        item === 'gap' ? (
          <span key={`gap-${i}`} aria-hidden className="px-1.5 text-faint">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? 'page' : undefined}
            aria-label={t('a11y.page', { page: item })}
            className={cn(
              'grid size-9 place-items-center rounded-xs text-[0.85rem] tabular transition-colors',
              item === page ? 'border border-gold text-gold-light' : 'text-ivory/75 hover:bg-white/5 hover:text-ivory',
            )}
          >
            {item}
          </button>
        ),
      )}
      <IconButton
        label={t('a11y.next')}
        icon={<ChevronRight />}
        size="sm"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      />
    </nav>
  );
}
