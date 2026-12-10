import { ArrowRight, CalendarCheck2, Clock3, MessageSquareQuote, Scissors } from 'lucide-react';
import { paths } from '@/app/paths';
import { QueryState } from '@/components/data/QueryState';
import { Section } from '@/components/layout/Section';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { Reveal, RevealGroup, RevealItem } from '@/components/motion/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { Eyebrow, Ornament, SectionHeading } from '@/components/ui/Typography';
import { media } from '@/content/media';
import { useBarbers, useGallery, useReviews, useServices, useSettings } from '@/features/catalog/api';
import { BarberCard, BarberCardsSkeleton } from '@/features/catalog/components/BarberCard';
import { GalleryGrid, GallerySkeleton } from '@/features/catalog/components/GalleryGrid';
import { ReviewCard, ReviewCardsSkeleton } from '@/features/catalog/components/ReviewCard';
import { ServiceCard, ServiceCardsSkeleton } from '@/features/catalog/components/ServiceCards';
import { ContactList, VisitSkeleton, WorkingHoursList } from '@/features/catalog/components/VisitInfo';
import { useI18n } from '@/i18n';

/** 3 · Brand introduction (brand copy only — no invented facts or figures). */
export function BrandIntro() {
  const { t } = useI18n();
  const photo = media.chairDetail;
  return (
    <section id="home-next" aria-labelledby="intro-title" className="relative py-24 md:py-36">
      <div className="container-noir grid items-center gap-14 lg:grid-cols-12 lg:gap-20">
        <Reveal className="relative lg:col-span-5">
          <Picture
            asset={photo}
            sizes="(min-width: 1024px) 38vw, 100vw"
            className="aspect-[4/5] rounded-md border border-line-soft"
          />
          <div
            aria-hidden
            className="absolute -right-4 -bottom-4 -z-10 hidden h-2/3 w-2/3 rounded-md border border-line lg:block"
          />
          <ImageCredit asset={photo} className="mt-3" />
        </Reveal>
        <Reveal delay={0.1} className="flex flex-col gap-8 lg:col-span-6 lg:col-start-7">
          <SectionHeading
            id="intro-title"
            eyebrow={t('home.intro.eyebrow')}
            title={t('home.intro.title')}
            accent={t('home.intro.accent')}
          />
          <div className="flex max-w-xl flex-col gap-5 text-[1.05rem] leading-relaxed text-ivory/75">
            <p>{t('home.intro.p1')}</p>
            <p>{t('home.intro.p2')}</p>
          </div>
          <Ornament className="w-48" />
          <ButtonLink to={paths.about} variant="link" rightIcon={<ArrowRight className="size-3.5" />} className="self-start">
            {t('home.intro.cta')}
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}

/** 4 · Featured services (from the API; the admin marks which ones are featured). */
export function FeaturedServices() {
  const { t } = useI18n();
  const query = useServices({ featured: true, limit: 6 });
  return (
    <Section
      id="featured-services"
      tone="raised"
      eyebrow={t('home.services.eyebrow')}
      title={t('home.services.title')}
      accent={t('home.services.accent')}
      description={t('home.services.description')}
      action={{ to: paths.services, label: t('home.services.all') }}
    >
      <QueryState
        query={query}
        skeleton={<ServiceCardsSkeleton />}
        isEmpty={(d) => d.data.length === 0}
        children={(d) => (
          <RevealGroup className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {d.data.map((service) => (
              <RevealItem key={service.id}>
                <ServiceCard service={service} />
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      />
    </Section>
  );
}

/** 5 · Meet our barbers. */
export function MeetBarbers() {
  const { t } = useI18n();
  const query = useBarbers({ limit: 4 });
  return (
    <Section
      id="barbers"
      eyebrow={t('home.barbers.eyebrow')}
      title={t('home.barbers.title')}
      accent={t('home.barbers.accent')}
      description={t('home.barbers.description')}
      action={{ to: paths.barbers, label: t('home.barbers.all') }}
    >
      <QueryState
        query={query}
        skeleton={<BarberCardsSkeleton />}
        isEmpty={(d) => d.data.length === 0}
        children={(d) => (
          <RevealGroup className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {d.data.map((barber) => (
              <RevealItem key={barber.id}>
                <BarberCard barber={barber} />
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      />
    </Section>
  );
}

const pillars = [
  { key: 'choose', icon: Scissors },
  { key: 'prices', icon: Clock3 },
  { key: 'reviews', icon: MessageSquareQuote },
  { key: 'online', icon: CalendarCheck2 },
] as const;

/** 6 · Why choose NOIR — each promise is something the platform actually does. */
export function WhyNoir() {
  const { t } = useI18n();
  const photo = media.beardScissors;
  return (
    <section
      aria-labelledby="why-title"
      className="relative overflow-hidden border-y border-line-soft bg-noir-surface/40 py-24 md:py-32"
    >
      <div className="container-noir grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="flex min-w-0 flex-col gap-12 lg:col-span-7">
          <Reveal>
            <SectionHeading
              id="why-title"
              eyebrow={t('home.why.eyebrow')}
              title={t('home.why.title')}
              accent={t('home.why.accent')}
            />
          </Reveal>
          <RevealGroup className="grid gap-px overflow-hidden rounded-md border border-line-soft bg-line-soft sm:grid-cols-2">
            {pillars.map(({ key, icon: Icon }, i) => (
              <RevealItem key={key} className="flex flex-col gap-4 bg-noir-bg p-7 md:p-8">
                <div className="flex items-center justify-between">
                  <span aria-hidden className="grid size-11 place-items-center rounded-full border border-line text-gold">
                    <Icon className="size-5 stroke-[1.3]" />
                  </span>
                  <span aria-hidden className="font-display text-xl text-gold-deep tabular">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="font-display text-[1.55rem] leading-tight text-ivory">{t(`home.why.items.${key}.title`)}</h3>
                <p className="text-[0.92rem] leading-relaxed text-muted">{t(`home.why.items.${key}.text`)}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
        <Reveal delay={0.15} className="min-w-0 lg:col-span-5">
          <Picture
            asset={photo}
            sizes="(min-width: 1024px) 36vw, 100vw"
            className="aspect-[3/4] h-full max-h-[44rem] w-full rounded-md border border-line-soft"
          />
          <ImageCredit asset={photo} className="mt-3" />
        </Reveal>
      </div>
    </section>
  );
}

/** 7 · Gallery preview. */
export function GalleryPreview() {
  const { t } = useI18n();
  const query = useGallery({ limit: 6 });
  return (
    <Section
      id="gallery"
      eyebrow={t('home.gallery.eyebrow')}
      title={t('home.gallery.title')}
      accent={t('home.gallery.accent')}
      action={{ to: paths.gallery, label: t('home.gallery.all') }}
    >
      <QueryState
        query={query}
        skeleton={<GallerySkeleton />}
        isEmpty={(d) => d.data.length === 0}
        children={(d) => <GalleryGrid items={d.data} />}
      />
    </Section>
  );
}

/** 8 · Customer testimonials — approved reviews of completed visits only. */
export function Testimonials() {
  const { t } = useI18n();
  const query = useReviews({ limit: 3 });
  return (
    <Section
      id="testimonials"
      tone="raised"
      eyebrow={t('home.reviews.eyebrow')}
      title={t('home.reviews.title')}
      accent={t('home.reviews.accent')}
      description={t('home.reviews.description')}
      action={{ to: paths.reviews, label: t('home.reviews.all') }}
    >
      <QueryState
        query={query}
        skeleton={<ReviewCardsSkeleton />}
        isEmpty={(d) => d.data.length === 0}
        empty={<NoReviewsYet />}
        children={(d) => (
          <RevealGroup className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {d.data.map((review) => (
              <RevealItem key={review.id}>
                <ReviewCard review={review} />
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      />
    </Section>
  );
}

export function NoReviewsYet() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center gap-4 rounded-md border border-dashed border-line px-6 py-14 text-center">
      <MessageSquareQuote aria-hidden className="size-7 stroke-[1.2] text-gold" />
      <h3 className="font-display text-2xl text-ivory">{t('reviews.emptyTitle')}</h3>
      <p className="max-w-md text-[0.92rem] text-muted">{t('reviews.emptyDescription')}</p>
    </div>
  );
}

/** 9 + 10 · Working hours and location / contact, both from the business settings. */
export function VisitSection() {
  const { t } = useI18n();
  const query = useSettings();
  const settings = query.data;
  return (
    <section id="visit" aria-label={t('home.visit.label')} className="relative py-24 md:py-32">
      <div className="container-noir grid gap-16 lg:grid-cols-2 lg:gap-20">
        <Reveal as="section" className="flex flex-col gap-10">
          <SectionHeading
            eyebrow={t('home.hours.eyebrow')}
            title={t('home.hours.title')}
            accent={t('home.hours.accent')}
            size="md"
          />
          {/* The one place that reports a failed settings request, so the section shows a single error. */}
          <QueryState query={query} skeleton={<VisitSkeleton />} children={(data) => <WorkingHoursList settings={data} />} />
        </Reveal>
        <Reveal as="section" delay={0.1} className="flex flex-col gap-10">
          <SectionHeading
            eyebrow={t('home.location.eyebrow')}
            title={t('home.location.title')}
            accent={t('home.location.accent')}
            size="md"
          />
          {settings ? <ContactList settings={settings} /> : query.isPending ? <VisitSkeleton /> : null}
          <div className="flex flex-col gap-3 xs:flex-row">
            <ButtonLink to={paths.book} rightIcon={<ArrowRight className="size-4" />}>
              {t('actions.book')}
            </ButtonLink>
            <ButtonLink to={paths.contact} variant="secondary">
              {t('home.location.more')}
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** Closing call to action before the footer. */
export function ClosingCta() {
  const { t } = useI18n();
  return (
    <section aria-labelledby="cta-title" className="grain relative overflow-hidden border-t border-line-soft py-24 md:py-32">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgb(198_165_107/0.12),transparent_60%)]"
      />
      <Reveal className="container-noir relative flex flex-col items-center gap-8 text-center">
        <Eyebrow centered>{t('home.cta.eyebrow')}</Eyebrow>
        <h2 id="cta-title" className="max-w-3xl font-display text-display-lg text-balance text-ivory">
          {t('home.cta.title')} <span className="font-display-italic text-gold-light">{t('home.cta.accent')}</span>
        </h2>
        <ButtonLink to={paths.book} size="lg" rightIcon={<ArrowRight className="size-4" />}>
          {t('actions.book')}
        </ButtonLink>
      </Reveal>
    </section>
  );
}
