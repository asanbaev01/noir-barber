import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/Typography';
import { cn } from '@/lib/cn';

interface SectionProps {
  id?: string;
  eyebrow?: ReactNode;
  title?: ReactNode;
  accent?: ReactNode;
  description?: ReactNode;
  /** "View all" style link shown next to the heading. */
  action?: { to: string; label: string };
  children: ReactNode;
  className?: string;
  tone?: 'base' | 'raised';
}

/** Standard vertical rhythm and heading row for public page sections. */
export function Section({ id, eyebrow, title, accent, description, action, children, className, tone = 'base' }: SectionProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={cn('relative py-24 md:py-32', tone === 'raised' && 'border-y border-line-soft bg-noir-surface/40', className)}
    >
      <div className="container-noir">
        {title && (
          <Reveal className="mb-14 flex flex-col gap-8 md:mb-16 md:flex-row md:items-end md:justify-between">
            <SectionHeading eyebrow={eyebrow} id={headingId} title={title} accent={accent} description={description} />
            {action && (
              <ButtonLink
                to={action.to}
                variant="link"
                rightIcon={<ArrowRight className="size-3.5" />}
                className="shrink-0 self-start md:self-auto"
              >
                {action.label}
              </ButtonLink>
            )}
          </Reveal>
        )}
        {children}
      </div>
    </section>
  );
}
