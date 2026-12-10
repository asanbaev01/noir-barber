import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon-only controls must have an accessible name. */
  label: string;
  icon: ReactNode;
  variant?: 'ghost' | 'outline' | 'solid';
  size?: 'sm' | 'md' | 'lg';
  badge?: boolean;
}

const variants = {
  ghost: 'text-ivory/80 hover:text-ivory hover:bg-white/6',
  outline: 'border border-line text-gold-light hover:border-gold hover:bg-gold/8',
  solid: 'bg-noir-elevated text-ivory border border-line-soft hover:border-line',
};
const sizes = { sm: 'size-8', md: 'size-10', lg: 'size-12' };

export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, icon, variant = 'ghost', size = 'md', badge, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-300 ease-(--ease-luxe) disabled:opacity-40',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="[&>svg]:size-[1.15rem] [&>svg]:stroke-[1.5]">
        {icon}
      </span>
      {badge && <span aria-hidden className="absolute top-2 right-2 size-1.5 rounded-full bg-gold ring-2 ring-noir-bg" />}
    </button>
  );
});
