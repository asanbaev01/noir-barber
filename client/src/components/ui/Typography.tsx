import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface SectionHeadingProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Second line set in gold italic, e.g. "Our" + "Story". */
  accent?: ReactNode;
  description?: ReactNode;
  align?: 'left' | 'center';
  as?: ElementType;
  size?: 'md' | 'lg' | 'xl';
  className?: string;
  id?: string;
}

const titleSizes = { md: 'text-display-md', lg: 'text-display-lg', xl: 'text-display-xl' };

export function SectionHeading({
  eyebrow,
  title,
  accent,
  description,
  align = 'left',
  as: Tag = 'h2',
  size = 'lg',
  className,
  id,
}: SectionHeadingProps) {
  const center = align === 'center';
  return (
    <div className={cn('flex flex-col gap-5', center && 'items-center text-center', className)}>
      {eyebrow && <Eyebrow centered={center}>{eyebrow}</Eyebrow>}
      <Tag id={id} className={cn('font-display font-normal text-balance text-ivory', titleSizes[size])}>
        {title}
        {accent && (
          <>
            {' '}
            <span className="font-display-italic text-gold-light">{accent}</span>
          </>
        )}
      </Tag>
      {description && (
        <p className={cn('max-w-xl text-[1.02rem] leading-relaxed text-pretty text-muted', center && 'mx-auto')}>{description}</p>
      )}
    </div>
  );
}

/** Small uppercase gold label with a leading rule. */
export function Eyebrow({ children, centered, className }: { children: ReactNode; centered?: boolean; className?: string }) {
  return (
    <p className={cn('eyebrow flex items-center gap-4', className)}>
      <span aria-hidden className="h-px w-10 bg-gold/70" />
      {children}
      {centered && <span aria-hidden className="h-px w-10 bg-gold/70" />}
    </p>
  );
}

/** Gold hairline with a central diamond, used between sections. */
export function Ornament({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('flex items-center gap-4', className)}>
      <span className="hairline flex-1" />
      <span className="size-1.5 rotate-45 border border-gold" />
      <span className="hairline flex-1" />
    </div>
  );
}
