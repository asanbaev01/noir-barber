import type { ReactNode } from 'react';
import { Monogram } from '@/components/brand/Logo';
import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading } from '@/components/ui/Typography';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

interface PageHeroProps {
  title: string;
  accent?: string;
  description?: string;
  eyebrow?: string;
  /** Extra content under the heading (filters, actions). */
  children?: ReactNode;
  compact?: boolean;
}

/** Standard header for every inner public page. */
export function PageHero({ title, accent, description, eyebrow, children, compact }: PageHeroProps) {
  const { t } = useI18n();
  return (
    <section
      className={cn(
        'grain relative overflow-hidden border-b border-line-soft',
        compact ? 'pt-32 pb-12 md:pt-40 md:pb-16' : 'pt-40 pb-16 md:pt-48 md:pb-24',
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,rgb(198_165_107/0.09),transparent_60%)]"
      />
      <Monogram className="pointer-events-none absolute top-24 -right-20 size-[22rem] opacity-[0.045] md:right-[6%]" />
      <div className="container-noir relative z-10 flex flex-col gap-10">
        <Reveal>
          <SectionHeading
            as="h1"
            size="xl"
            eyebrow={eyebrow ?? `${t('brand.name')} · ${t('brand.tagline')}`}
            title={title}
            accent={accent}
            description={description}
          />
        </Reveal>
        {children}
      </div>
    </section>
  );
}
