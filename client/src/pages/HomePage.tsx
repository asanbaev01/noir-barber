import { m } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { paths } from '@/app/paths';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { ButtonLink } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Typography';
import { media } from '@/content/media';
import { useI18n } from '@/i18n';
import { EASE_LUXE } from '@/lib/motion';
import {
  BrandIntro,
  ClosingCta,
  FeaturedServices,
  GalleryPreview,
  MeetBarbers,
  Testimonials,
  VisitSection,
  WhyNoir,
} from './home/HomeSections';

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 28 },
  animate: { opacity: 1, y: 0, transition: { duration: 1.1, ease: EASE_LUXE, delay } },
});

export default function HomePage() {
  const { t } = useI18n();
  const hero = media.heroShave;

  return (
    <>
      <section aria-labelledby="hero-title" className="grain relative flex min-h-[100svh] items-end overflow-hidden">
        <m.div
          className="absolute inset-0"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1, transition: { duration: 2.4, ease: EASE_LUXE } }}
        >
          <Picture
            asset={hero}
            sizes="100vw"
            priority
            className="size-full"
            imgClassName="brightness-[0.95] contrast-[1.05] saturate-[0.8]"
          />
        </m.div>
        {/* Cinematic grading: left vignette for legibility, dark floor, faint gold rim light. */}
        <div
          aria-hidden
          className="absolute inset-0 hidden bg-gradient-to-r from-noir-bg/95 via-noir-bg/55 to-transparent md:block"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-noir-bg via-noir-bg/70 to-noir-bg/25 md:via-noir-bg/10 md:to-noir-bg/45"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,rgb(198_165_107/0.10),transparent_55%)]"
        />

        <div
          aria-hidden
          className="absolute top-0 bottom-0 left-[max(1.25rem,calc((100vw-82rem)/2+3rem))] hidden w-px bg-gradient-to-b from-transparent via-gold/30 to-transparent xl:block"
        />

        <div className="container-noir relative z-10 pt-40 pb-24 md:pb-32">
          <div className="max-w-3xl xl:pl-14">
            <m.div {...rise(0.15)}>
              <Eyebrow>{t('home.eyebrow')}</Eyebrow>
            </m.div>
            <m.h1
              id="hero-title"
              {...rise(0.3)}
              className="mt-8 font-display text-display-2xl font-normal text-balance text-ivory"
            >
              {t('home.title')} <br />
              <span className="font-display-italic text-gold-light">{t('home.titleAccent')}</span>
            </m.h1>
            <m.p {...rise(0.5)} className="mt-8 max-w-lg text-[1.08rem] leading-relaxed text-pretty text-ivory/75">
              {t('home.subtitle')}
            </m.p>
            <m.div {...rise(0.65)} className="mt-11 flex flex-col gap-4 xs:flex-row">
              <ButtonLink to={paths.book} size="lg" rightIcon={<ArrowRight className="size-4" />}>
                {t('actions.book')}
              </ButtonLink>
              <ButtonLink to={paths.services} size="lg" variant="secondary">
                {t('home.secondaryCta')}
              </ButtonLink>
            </m.div>
          </div>
        </div>

        <div className="absolute right-0 bottom-6 left-0 z-10">
          <div className="container-noir flex items-end justify-between">
            <m.a
              href="#home-next"
              {...rise(1)}
              className="group hidden items-center gap-4 text-[0.62rem] font-semibold tracking-[0.3em] text-muted uppercase hover:text-ivory md:flex xl:pl-14"
            >
              <span className="relative block h-12 w-px overflow-hidden bg-line">
                <span className="absolute inset-x-0 top-0 h-1/2 animate-scroll-cue bg-gold motion-reduce:animate-none" />
              </span>
              {t('home.scroll')}
            </m.a>
            <ImageCredit asset={hero} className="ml-auto" />
          </div>
        </div>
      </section>

      <BrandIntro />
      <FeaturedServices />
      <MeetBarbers />
      <WhyNoir />
      <GalleryPreview />
      <Testimonials />
      <VisitSection />
      <ClosingCta />
    </>
  );
}
