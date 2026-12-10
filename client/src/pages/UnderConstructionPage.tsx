import { Hammer } from 'lucide-react';
import { paths } from '@/app/paths';
import { Monogram } from '@/components/brand/Logo';
import { Reveal } from '@/components/motion/Reveal';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { Ornament, SectionHeading } from '@/components/ui/Typography';
import { useI18n, type TranslationKey } from '@/i18n';

export type PageKey =
  'services' | 'barbers' | 'barberDetails' | 'gallery' | 'about' | 'reviews' | 'contact' | 'booking' | 'login' | 'register';

/** Standard page header used by every public page. */
export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="grain relative overflow-hidden border-b border-line-soft pt-40 pb-16 md:pt-48 md:pb-24">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,rgb(198_165_107/0.09),transparent_60%)]"
      />
      <Monogram className="pointer-events-none absolute top-24 -right-20 size-[22rem] opacity-[0.045] md:right-[6%]" />
      <div className="container-noir relative z-10">
        <Reveal>
          <SectionHeading as="h1" size="xl" eyebrow={eyebrow} title={title} description={description} />
        </Reveal>
      </div>
    </section>
  );
}

/**
 * Honest placeholder for routes whose content is built in Phase 3.
 * It says clearly that the page is in progress instead of showing invented content.
 */
export function ConstructionNotice() {
  const { t } = useI18n();
  return (
    <section className="container-noir py-20 md:py-28">
      <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-7 text-center">
        <div aria-hidden className="grid size-16 place-items-center rounded-full border border-line text-gold">
          <Hammer className="size-6 stroke-[1.25]" />
        </div>
        <Badge tone="gold" dot>
          {t('construction.badge')}
        </Badge>
        <h2 className="font-display text-display-md text-ivory">{t('construction.title')}</h2>
        <p className="text-muted">{t('construction.description')}</p>
        <Ornament className="w-40" />
        <ButtonLink to={paths.home} variant="link">
          {t('states.goHome')}
        </ButtonLink>
      </Reveal>
    </section>
  );
}

export function makeUnderConstructionPage(page: PageKey) {
  return function UnderConstructionPage() {
    const { t } = useI18n();
    return (
      <>
        <PageHero
          eyebrow={`${t('brand.name')} · ${t('brand.tagline')}`}
          title={t(`pages.${page}.title` as TranslationKey)}
          description={t(`pages.${page}.description` as TranslationKey)}
        />
        <ConstructionNotice />
      </>
    );
  };
}
