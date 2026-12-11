import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Section block used on every dashboard page. */
export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('flex flex-col gap-5 rounded-md border border-line-soft bg-noir-surface/60 p-5 md:p-7', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-display text-[1.6rem] leading-tight text-ivory">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageStack({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 md:gap-8">{children}</div>;
}

/** Label/value pair for detail views. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-[0.68rem] font-semibold tracking-[0.18em] text-muted uppercase">{label}</dt>
      <dd className="text-[0.95rem] text-ivory">{children}</dd>
    </div>
  );
}
