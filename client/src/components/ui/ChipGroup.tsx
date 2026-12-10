import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ChipOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Secondary line, e.g. weekday under a date number. */
  caption?: ReactNode;
  disabled?: boolean;
  /** Accessible name when the visible label is not enough. */
  ariaLabel?: string;
}

interface Props<T extends string> {
  label: string;
  options: ChipOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  layout?: 'row' | 'grid';
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * Single-choice chips with radio-group semantics and arrow-key navigation.
 * Used for date strips, time slots and filters.
 */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  layout = 'row',
  size = 'md',
  className,
}: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
  const selectedIndex = options.findIndex((o) => o.value === value);
  const focusIndex = selectedIndex >= 0 && !options[selectedIndex]?.disabled ? selectedIndex : enabled[0];

  function onKeyDown(e: KeyboardEvent, index: number) {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const pos = enabled.indexOf(index);
    let next = pos;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (pos + 1) % enabled.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (pos - 1 + enabled.length) % enabled.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = enabled.length - 1;
    const target = enabled[next];
    if (target === undefined) return;
    refs.current[target]?.focus();
    onChange(options[target]!.value);
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        layout === 'row'
          ? 'flex snap-x gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none]'
          : 'grid grid-cols-3 gap-2.5 sm:grid-cols-4',
        className,
      )}
    >
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={o.ariaLabel}
            disabled={o.disabled}
            tabIndex={i === focusIndex ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'flex shrink-0 snap-start flex-col items-center justify-center rounded-sm border tabular transition-all duration-300 ease-(--ease-luxe)',
              size === 'lg' ? 'min-w-16 px-4 py-3' : 'h-11 min-w-20 px-4',
              selected
                ? 'border-gold bg-gold text-noir-bg shadow-glow'
                : 'border-line-soft bg-noir-surface text-ivory hover:border-line-strong hover:bg-noir-elevated',
              o.disabled &&
                'border-transparent bg-transparent text-faint line-through decoration-faint/60 hover:border-transparent hover:bg-transparent',
            )}
          >
            <span
              className={cn(size === 'lg' ? 'font-display text-2xl leading-none font-medium' : 'text-[0.88rem] font-semibold')}
            >
              {o.label}
            </span>
            {o.caption && (
              <span
                className={cn(
                  'mt-1.5 text-[0.62rem] font-semibold tracking-[0.18em] uppercase',
                  selected ? 'text-noir-bg/70' : 'text-muted',
                )}
              >
                {o.caption}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
