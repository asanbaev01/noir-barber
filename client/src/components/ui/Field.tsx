import { useId, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export interface ControlProps {
  id: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
  'aria-required'?: true;
}

interface FieldProps {
  label: ReactNode;
  /** Translation key or plain message. Validation keys from @noir/shared are translated automatically. */
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  optional?: boolean;
  className?: string;
  /** Hide the visible label (still announced to screen readers). */
  srOnlyLabel?: boolean;
  children: (control: ControlProps) => ReactNode;
}

/**
 * Wires label, hint and error to a control with the right ids and ARIA attributes,
 * and translates validation codes (e.g. "validation.required") into the active language.
 */
export function Field({ label, error, hint, required, optional, className, srOnlyLabel, children }: FieldProps) {
  const { t, tDynamic } = useI18n();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label
        htmlFor={id}
        className={cn(
          'flex items-baseline gap-2 text-[0.7rem] font-semibold tracking-[0.18em] text-ivory/70 uppercase',
          srOnlyLabel && 'sr-only',
        )}
      >
        {label}
        {required && (
          <span aria-hidden className="text-gold">
            *
          </span>
        )}
        {optional && !required && (
          <span className="text-[0.65rem] font-medium tracking-normal text-faint normal-case">({t('form.optional')})</span>
        )}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
        'aria-required': required ? true : undefined,
      })}
      {error ? (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-[0.8rem] text-danger">
          <span aria-hidden className="inline-block size-1 rotate-45 bg-danger" />
          {tDynamic(error, undefined, error)}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-[0.8rem] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
