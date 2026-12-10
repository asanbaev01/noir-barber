import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'surface' | 'elevated' | 'outline' | 'glass';
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const variants = {
  surface: 'bg-noir-surface border border-line-soft',
  elevated: 'bg-noir-elevated border border-line-soft shadow-lift',
  outline: 'border border-line bg-transparent',
  glass: 'glass border border-white/8',
};
const paddings = { none: '', sm: 'p-4', md: 'p-6', lg: 'p-8 md:p-10' };

export function Card({ variant = 'surface', interactive, padding = 'md', className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'relative rounded-md',
        variants[variant],
        paddings[padding],
        interactive &&
          'transition-[border-color,transform,background-color] duration-500 ease-(--ease-luxe) hover:-translate-y-0.5 hover:border-line-strong',
        className,
      )}
      {...rest}
    />
  );
}

/** Small metric tile for dashboards. Only ever fed with real, database-derived values. */
export function StatTile({ label, value, hint, className }: { label: string; value: string; hint?: string; className?: string }) {
  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <span className="eyebrow text-muted">{label}</span>
      <span className="font-display text-4xl leading-none font-medium text-ivory tabular">{value}</span>
      {hint && <span className="text-[0.8rem] text-muted">{hint}</span>}
    </Card>
  );
}
