import { Check } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { BOOKING_STEPS, type BookingStep } from './url';

/** Step indicator. Completed steps are links back to that step (changing them resets later choices). */
export function BookingStepper({ current, onSelect }: { current: BookingStep; onSelect: (step: BookingStep) => void }) {
  const { t } = useI18n();
  const currentIndex = BOOKING_STEPS.indexOf(current);
  return (
    <nav aria-label={t('booking.stepsLabel')}>
      <ol className="grid grid-cols-4 gap-2 md:gap-4">
        {BOOKING_STEPS.map((step, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          const content = (
            <>
              <span
                aria-hidden
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full border text-[0.75rem] font-semibold tabular transition-colors',
                  active && 'border-gold bg-gold text-noir-bg',
                  done && 'border-gold/60 text-gold',
                  !active && !done && 'border-line-soft text-faint',
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  'hidden text-[0.72rem] font-semibold tracking-[0.16em] uppercase sm:block',
                  active ? 'text-ivory' : 'text-muted',
                )}
              >
                {t(`booking.steps.${step}`)}
              </span>
              <span className="sr-only sm:hidden">{t(`booking.steps.${step}`)}</span>
            </>
          );
          return (
            <li key={step} className="flex flex-col gap-3">
              <span aria-hidden className={cn('h-px w-full', i <= currentIndex ? 'bg-gold' : 'bg-line-soft')} />
              {done ? (
                <button
                  type="button"
                  onClick={() => onSelect(step)}
                  className="flex items-center gap-3 text-left hover:[&>span]:text-ivory"
                >
                  {content}
                  <span className="sr-only">({t('booking.change')})</span>
                </button>
              ) : (
                <span className="flex items-center gap-3" aria-current={active ? 'step' : undefined}>
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p aria-hidden className="mt-4 text-[0.72rem] font-semibold tracking-[0.16em] text-ivory uppercase sm:hidden">
        {currentIndex + 1}/{BOOKING_STEPS.length} · {t(`booking.steps.${current}`)}
      </p>
    </nav>
  );
}
