import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  description?: ReactNode;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, className, id, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label htmlFor={inputId} className={cn('group flex cursor-pointer items-start gap-3', className)}>
      <span className="relative mt-0.5 inline-flex size-5 shrink-0">
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="peer size-5 cursor-pointer appearance-none rounded-xs border border-line-strong bg-noir-surface transition-colors checked:border-gold checked:bg-gold group-hover:border-gold focus-visible:outline-1 focus-visible:outline-offset-3 focus-visible:outline-gold-light disabled:cursor-not-allowed disabled:opacity-40"
          {...rest}
        />
        <Check
          aria-hidden
          className="pointer-events-none absolute inset-0 m-auto size-3.5 scale-50 stroke-[2.5] text-noir-bg opacity-0 transition-all duration-200 peer-checked:scale-100 peer-checked:opacity-100"
        />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[0.92rem] text-ivory">{label}</span>
        {description && <span className="text-[0.82rem] text-muted">{description}</span>}
      </span>
    </label>
  );
});

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function Switch({ checked, onCheckedChange, label, description, disabled, className }: SwitchProps) {
  const id = useId();
  return (
    <div className={cn('flex items-center justify-between gap-6', className)}>
      <span className="flex flex-col gap-0.5">
        <span id={`${id}-label`} className="text-[0.92rem] text-ivory">
          {label}
        </span>
        {description && <span className="text-[0.82rem] text-muted">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-300 ease-(--ease-luxe) disabled:opacity-40',
          checked ? 'border-gold bg-gold/90' : 'border-line-strong bg-noir-surface',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'inline-block size-5 rounded-full shadow-md transition-transform duration-300 ease-(--ease-luxe)',
            checked ? 'translate-x-[1.375rem] bg-noir-bg' : 'translate-x-1 bg-ivory/80',
          )}
        />
      </button>
    </div>
  );
}
