import type { HTMLAttributes } from 'react';
import type { AppointmentStatus } from '@noir/shared';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export type BadgeTone = 'gold' | 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const tones: Record<BadgeTone, string> = {
  gold: 'border-gold/40 bg-gold/10 text-gold-light',
  neutral: 'border-line-soft bg-white/4 text-ivory/75',
  success: 'border-success/35 bg-success/10 text-success',
  warning: 'border-warning/35 bg-warning/10 text-warning',
  danger: 'border-danger/35 bg-danger/10 text-danger',
  info: 'border-info/35 bg-info/10 text-info',
};

interface Props extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
}

export function Badge({ tone = 'neutral', dot, className, children, ...rest }: Props) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[0.64rem] font-semibold tracking-[0.14em] whitespace-nowrap uppercase',
        tones[tone],
        className,
      )}
      {...rest}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

const statusTone: Record<AppointmentStatus, BadgeTone> = {
  pending: 'warning',
  confirmed: 'gold',
  completed: 'success',
  cancelled: 'neutral',
  no_show: 'danger',
};

export function StatusBadge({ status, className }: { status: AppointmentStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <Badge tone={statusTone[status]} dot className={className}>
      {t(`status.${status}`)}
    </Badge>
  );
}
