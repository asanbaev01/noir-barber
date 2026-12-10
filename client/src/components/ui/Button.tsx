import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cn } from '@/lib/cn';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'subtle' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface StyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

const base =
  'group/btn relative inline-flex shrink-0 items-center justify-center gap-2.5 overflow-hidden whitespace-nowrap ' +
  'font-sans font-semibold uppercase tracking-[0.16em] select-none ' +
  'transition-[background-color,color,border-color,box-shadow,transform] duration-300 ease-(--ease-luxe) ' +
  'focus-visible:outline-offset-4 disabled:pointer-events-none disabled:opacity-45 active:translate-y-px';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-gold text-noir-bg hover:bg-gold-light hover:shadow-glow ' +
    // slow light sweep across the gold surface
    "before:absolute before:inset-y-0 before:-left-1/2 before:w-1/3 before:skew-x-[-20deg] before:bg-white/25 before:opacity-0 before:content-[''] " +
    'before:transition-[left,opacity] before:duration-700 before:ease-(--ease-luxe) hover:before:left-[120%] hover:before:opacity-100',
  secondary: 'border border-line-strong text-gold-light hover:border-gold hover:bg-gold/8 hover:text-ivory',
  ghost: 'text-ivory/85 hover:bg-white/5 hover:text-ivory',
  subtle: 'bg-noir-elevated text-ivory border border-line-soft hover:border-line hover:bg-noir-raised',
  danger: 'border border-danger/50 text-danger hover:bg-danger/10 hover:border-danger',
  link: 'h-auto px-0 tracking-[0.14em] text-gold hover:text-gold-light link-underline',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-[0.6875rem] rounded-xs',
  md: 'h-11 px-6 text-[0.72rem] rounded-xs',
  lg: 'h-14 px-9 text-[0.78rem] rounded-xs',
};

export function buttonStyles({ variant = 'primary', size = 'md', fullWidth, className }: StyleOptions = {}) {
  return cn(
    base,
    variant !== 'link' && sizes[size],
    variant === 'link' && 'text-[0.72rem]',
    variants[variant],
    fullWidth && 'w-full',
    className,
  );
}

interface ContentProps {
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  loading?: boolean;
  children?: ReactNode;
}

function ButtonContent({ leftIcon, rightIcon, loading, children }: ContentProps) {
  return (
    <>
      {loading ? <Spinner size="sm" className="relative" /> : leftIcon}
      <span className="relative">{children}</span>
      {rightIcon && (
        <span className="relative transition-transform duration-300 ease-(--ease-luxe) group-hover/btn:translate-x-1">
          {rightIcon}
        </span>
      )}
    </>
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleOptions, ContentProps {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, fullWidth, className, leftIcon, rightIcon, loading, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, size, fullWidth, className })}
      {...rest}
    >
      <ButtonContent leftIcon={leftIcon} rightIcon={rightIcon} loading={loading}>
        {children}
      </ButtonContent>
    </button>
  );
});

export interface ButtonLinkProps extends LinkProps, StyleOptions, Omit<ContentProps, 'loading'> {}

/** A router link styled as a button: navigation stays semantic (<a>), visuals stay consistent. */
export function ButtonLink({ variant, size, fullWidth, className, leftIcon, rightIcon, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonStyles({ variant, size, fullWidth, className })} {...rest}>
      <ButtonContent leftIcon={leftIcon} rightIcon={rightIcon}>
        {children}
      </ButtonContent>
    </Link>
  );
}
