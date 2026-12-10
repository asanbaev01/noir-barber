import { Link } from 'react-router';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

interface Props {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  withTagline?: boolean;
}

const sizes = { sm: 'text-[1.35rem]', md: 'text-[1.7rem]', lg: 'text-[2.6rem]' };

/** Typographic wordmark: spaced serif NOIR with a hairline and small-caps tagline. */
export function Logo({ className, size = 'md', withTagline = true }: Props) {
  const { t } = useI18n();
  return (
    <Link to="/" className={cn('group inline-flex flex-col items-start leading-none', className)}>
      <span
        className={cn(
          'font-display font-medium tracking-[0.42em] text-ivory transition-colors duration-500 group-hover:text-gold-light',
          sizes[size],
        )}
        style={{ marginRight: '-0.42em' }}
      >
        NOIR
      </span>
      {withTagline && (
        <span className="mt-1.5 flex w-full items-center gap-2">
          <span aria-hidden className="h-px flex-1 bg-gold/50" />
          <span className="text-[0.5rem] font-semibold tracking-[0.38em] whitespace-nowrap text-gold uppercase">Barber Club</span>
          <span aria-hidden className="h-px flex-1 bg-gold/50" />
        </span>
      )}
      <span className="sr-only">, {t('nav.home')}</span>
    </Link>
  );
}

/** Monogram seal used in empty states, loaders and the footer. */
export function Monogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={cn('text-gold', className)}>
      <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" strokeOpacity=".35" />
      <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeOpacity=".6" strokeDasharray="1 3.2" />
      <path d="M41 82V38h4l30 37V38h4v44h-4L45 45v37z" fill="currentColor" />
    </svg>
  );
}
