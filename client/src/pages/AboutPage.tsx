import { ArrowRight } from 'lucide-react';
import { paths } from '@/app/paths';
import { PageHero } from '@/components/layout/PageHero';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { Reveal, RevealGroup, RevealItem } from '@/components/motion/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { Ornament, SectionHeading } from '@/components/ui/Typography';
import { media } from '@/content/media';
import { useI18n } from '@/i18n';
import { ClosingCta } from './home/HomeSections';

const principles = ['craft', 'calm', 'time'] as const;

/** Brand story and principles. Written as brand copy: no founding years, client counts or other invented figures. */
export default function AboutPage() {
  const { t } = useI18n();
  const interior = media.aboutInterior;
  const tools = media.aboutTools;

  return (
    <>
      <PageHero title={t('pages.about.title')} accent={t('pages.about.accent')} description={t('pages.about.description')} />

      <section aria-labelledby="story-title" className="py-24 md:py-32">
        <div className="container-noir grid items-center gap-14 lg:grid-cols-12 lg:gap-20">
          <Reveal className="flex flex-col gap-8 lg:col-span-6">
            <SectionHeading
              id="story-title"
              eyebrow={t('about.story.eyebrow')}
              title={t('about.story.title')}
              accent={t('about.story.accent')}
            />
            <div className="flex max-w-xl flex-col gap-5 text-[1.05rem] leading-relaxed text-ivory/75">
              <p>{t('about.story.p1')}</p>
              <p>{t('about.story.p2')}</p>
              <p>{t('about.story.p3')}</p>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-5 lg:col-start-8">
            <Picture
              asset={interior}
              sizes="(min-width: 1024px) 38vw, 100vw"
              className="aspect-[4/5] rounded-md border border-line-soft"
            />
            <ImageCredit asset={interior} className="mt-3" />
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="principles-title" className="border-y border-line-soft bg-noir-surface/40 py-24 md:py-32">
        <div className="container-noir flex flex-col gap-16">
          <Reveal>
            <SectionHeading
              id="principles-title"
              align="center"
              eyebrow={t('about.principles.eyebrow')}
              title={t('about.principles.title')}
              accent={t('about.principles.accent')}
            />
          </Reveal>
          <RevealGroup className="grid gap-10 md:grid-cols-3 md:gap-8">
            {principles.map((key, i) => (
              <RevealItem key={key} className="flex flex-col items-center gap-5 text-center">
                <span aria-hidden className="font-display text-5xl text-gold/60 italic tabular">
                  {['I', 'II', 'III'][i]}
                </span>
                <Ornament className="w-24" />
                <h3 className="font-display text-[1.75rem] text-ivory">{t(`about.principles.${key}.title`)}</h3>
                <p className="max-w-xs text-[0.95rem] leading-relaxed text-muted">{t(`about.principles.${key}.text`)}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      <section aria-labelledby="ritual-title" className="py-24 md:py-32">
        <div className="container-noir grid items-center gap-14 lg:grid-cols-12 lg:gap-20">
          <Reveal className="lg:col-span-6">
            <Picture
              asset={tools}
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="aspect-[4/3] rounded-md border border-line-soft"
            />
            <ImageCredit asset={tools} className="mt-3" />
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col gap-8 lg:col-span-5 lg:col-start-8">
            <SectionHeading
              id="ritual-title"
              eyebrow={t('about.ritual.eyebrow')}
              title={t('about.ritual.title')}
              accent={t('about.ritual.accent')}
            />
            <ol className="flex flex-col">
              {(['consult', 'craft', 'finish'] as const).map((step, i) => (
                <li key={step} className="flex gap-5 border-b border-line-soft py-5 last:border-b-0">
                  <span aria-hidden className="pt-1 font-display text-xl text-gold tabular">
                    0{i + 1}
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-[1.02rem] font-semibold text-ivory">{t(`about.ritual.${step}.title`)}</h3>
                    <p className="text-[0.92rem] leading-relaxed text-muted">{t(`about.ritual.${step}.text`)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="flex flex-col gap-3 xs:flex-row">
              <ButtonLink to={paths.services} variant="secondary">
                {t('home.secondaryCta')}
              </ButtonLink>
              <ButtonLink to={paths.barbers} variant="link" rightIcon={<ArrowRight className="size-3.5" />}>
                {t('home.barbers.all')}
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </section>

      <ClosingCta />
    </>
  );
}
