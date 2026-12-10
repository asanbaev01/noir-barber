import {
  forwardRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export const controlStyles =
  'w-full rounded-xs border border-line-soft bg-noir-surface text-ivory placeholder:text-faint ' +
  'transition-[border-color,background-color,box-shadow] duration-300 ease-(--ease-luxe) ' +
  'hover:border-line focus:border-gold focus:bg-noir-elevated focus:outline-none focus:ring-1 focus:ring-gold/30 ' +
  'aria-invalid:border-danger/70 aria-invalid:focus:ring-danger/25 disabled:opacity-50 disabled:cursor-not-allowed';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  inputSize?: 'md' | 'lg';
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { leftIcon, rightSlot, inputSize = 'md', className, ...rest },
  ref,
) {
  return (
    <div className="relative flex items-center">
      {leftIcon && (
        <span aria-hidden className="pointer-events-none absolute left-4 text-muted [&>svg]:size-4 [&>svg]:stroke-[1.5]">
          {leftIcon}
        </span>
      )}
      <input
        ref={ref}
        className={cn(
          controlStyles,
          inputSize === 'lg' ? 'h-14 px-5 text-base' : 'h-12 px-4 text-[0.95rem]',
          leftIcon && 'pl-11',
          rightSlot && 'pr-12',
          className,
        )}
        {...rest}
      />
      {rightSlot && <span className="absolute right-1.5 flex items-center">{rightSlot}</span>}
    </div>
  );
});

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'rightSlot'>>(
  function PasswordInput(props, ref) {
    const { t } = useI18n();
    const [visible, setVisible] = useState(false);
    const label = visible ? t('form.hidePassword') : t('form.showPassword');
    return (
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        autoComplete="current-password"
        {...props}
        rightSlot={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={label}
            aria-pressed={visible}
            title={label}
            className="inline-flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:text-gold-light"
          >
            {visible ? <EyeOff className="size-4 stroke-[1.5]" /> : <Eye className="size-4 stroke-[1.5]" />}
          </button>
        }
      />
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, rows = 4, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(controlStyles, 'min-h-28 resize-y px-4 py-3 text-[0.95rem] leading-relaxed', className)}
      {...rest}
    />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...rest },
  ref,
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(controlStyles, 'h-12 appearance-none pr-11 pl-4 text-[0.95rem] [&>option]:bg-noir-elevated', className)}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 stroke-[1.5] text-gold"
      />
    </div>
  );
});
