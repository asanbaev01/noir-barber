import { ArrowLeft, ArrowRight, UserRoundX } from 'lucide-react';
import { Link, useParams } from 'react-router';
import type { BarberDTO } from '@noir/shared';
import { paths } from '@/app/paths';
import { Monogram } from '@/components/brand/Logo';
import { QueryError, QueryState } from '@/components/data/QueryState';
import { Section } from '@/components/layout/Section';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { Reveal } from '@/components/motion/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import { Eyebrow } from '@/components/ui/Typography';
import { useBarber, useGallery, useReviews, useServices } from '@/features/catalog/api';
import { BarberRating } from '@/features/catalog/components/BarberCard';
import { GalleryGrid, GallerySkeleton } from '@/features/catalog/components/GalleryGrid';
import { ReviewCard, ReviewCardsSkeleton } from '@/features/catalog/components/ReviewCard';
import { ServiceRow, ServiceRowsSkeleton } from '@/features/catalog/components/ServiceCards';
import { FavoriteButton } from '@/features/account/FavoriteButton';
import { bookingHref } from '@/features/booking/url';
import { useI18n } from '@/i18n';
import { isNotFound } from '@/services/http';
import { NoReviewsYet } from './home/HomeSections';

export default function BarberDetailsPage() {
  const { slug = '' } = useParams();
  const query = useBarber(slug);

  if (query.isPending) return <BarberSkeleton />;
  if (query.isError) {
    return (
      <div className="container-noir pt-40 pb-24">
        {isNotFound(query.error) ? (
          <BarberNotFound />
        ) : (
          <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} headingAs="h1" />
        )}
      </div>
    );
  }
  return <BarberProfile barber={query.data} />;
}

function BarberProfile({ barber }: { barber: BarberDTO }) {
  const { t, l } = useI18n();
  return (
    <>
      <section
        aria-labelledby="barber-name"
        className="grain relative overflow-hidden border-b border-line-soft pt-32 pb-20 md:pt-40"
      >
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgb(198_165_107/0.09),transparent_55%)]"
        />
        <div className="container-noir relative grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            {barber.photo ? (
              <>
                <Picture
                  asset={barber.photo}
                  priority
                  sizes="(min-width: 1024px) 38vw, 100vw"
                  className="aspect-[4/5] rounded-md border border-line-soft"
                />
                <ImageCredit asset={barber.photo} className="mt-3" />
              </>
            ) : (
              <div className="grid aspect-[4/5] place-items-center rounded-md border border-line-soft bg-noir-elevated">
                <Monogram className="size-32 opacity-40" />
              </div>
            )}
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col gap-8 lg:col-span-6 lg:col-start-7 lg:pt-10">
            <Link
              to={paths.barbers}
              className="flex items-center gap-2 self-start text-[0.7rem] font-semibold tracking-[0.2em] text-muted uppercase hover:text-ivory"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              {t('barbers.allBarbers')}
            </Link>
            <Eyebrow>{l(barber.title)}</Eyebrow>
            <h1 id="barber-name" className="font-display text-display-xl text-balance text-ivory">
              {barber.fullName}
            </h1>
            <BarberRating barber={barber} />
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line-soft bg-line-soft">
              <div className="flex flex-col gap-1 bg-noir-bg p-5">
                <dt className="eyebrow text-muted">{t('barbers.experienceLabel')}</dt>
                <dd className="font-display text-3xl text-ivory">{t('barbers.experience', { count: barber.experienceYears })}</dd>
              </div>
              <div className="flex flex-col gap-1 bg-noir-bg p-5">
                <dt className="eyebrow text-muted">{t('barbers.servicesLabel')}</dt>
                <dd className="font-display text-3xl text-ivory tabular">{barber.serviceIds.length}</dd>
              </div>
            </dl>
            <p className="max-w-xl text-[1.05rem] leading-relaxed whitespace-pre-line text-ivory/75">{l(barber.biography)}</p>
            {barber.specialties.length > 0 && (
              <div className="flex flex-col gap-3">
                <h2 className="eyebrow text-muted">{t('barbers.specialties')}</h2>
                <ul className="flex flex-wrap gap-2">
                  {barber.specialties.map((s, i) => (
                    <li key={i} className="rounded-xs border border-line px-3 py-1.5 text-[0.82rem] text-ivory/85">
                      {l(s)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-col gap-3 self-start xs:flex-row">
              <ButtonLink to={bookingHref({ barber: barber.slug })} size="lg" rightIcon={<ArrowRight className="size-4" />}>
                {t('barbers.bookWith', { name: barber.fullName.split(' ')[0] ?? barber.fullName })}
              </ButtonLink>
              <FavoriteButton barberId={barber.id} />
            </div>
          </Reveal>
        </div>
      </section>
      <BarberServices barber={barber} />
      <BarberWork barber={barber} />
      <BarberReviews barber={barber} />
    </>
  );
}

function BarberServices({ barber }: { barber: BarberDTO }) {
  const { t } = useI18n();
  const query = useServices();
  return (
    <Section id="barber-services" title={t('barbers.servicesTitle')} accent={t('barbers.servicesAccent')}>
      <QueryState
        query={query}
        skeleton={<ServiceRowsSkeleton count={3} />}
        isEmpty={(d) => !d.data.some((s) => barber.serviceIds.includes(s.id))}
        children={(d) => (
          <ul>
            {d.data
              .filter((s) => barber.serviceIds.includes(s.id))
              .map((s) => (
                <ServiceRow key={s.id} service={s} />
              ))}
          </ul>
        )}
      />
    </Section>
  );
}

function BarberWork({ barber }: { barber: BarberDTO }) {
  const { t } = useI18n();
  const query = useGallery({ barber: barber.slug, limit: 12 });
  // A barber without published work simply has no "Work" block.
  if (query.isSuccess && query.data.data.length === 0) return null;
  return (
    <Section id="barber-work" tone="raised" title={t('barbers.workTitle')} accent={t('barbers.workAccent')}>
      <QueryState query={query} skeleton={<GallerySkeleton count={3} />} children={(d) => <GalleryGrid items={d.data} />} />
    </Section>
  );
}

function BarberReviews({ barber }: { barber: BarberDTO }) {
  const { t } = useI18n();
  const query = useReviews({ barber: barber.slug, limit: 6 });
  return (
    <Section
      id="barber-reviews"
      title={t('barbers.reviewsTitle')}
      accent={t('barbers.reviewsAccent')}
      action={{ to: `${paths.reviews}?barber=${barber.slug}`, label: t('home.reviews.all') }}
    >
      <QueryState
        query={query}
        skeleton={<ReviewCardsSkeleton />}
        isEmpty={(d) => d.data.length === 0}
        empty={<NoReviewsYet />}
        children={(d) => (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {d.data.map((r) => (
              <ReviewCard key={r.id} review={r} showBarber={false} />
            ))}
          </div>
        )}
      />
    </Section>
  );
}

function BarberNotFound() {
  const { t } = useI18n();
  return (
    <EmptyState
      icon={<UserRoundX />}
      headingAs="h1"
      title={t('barbers.notFoundTitle')}
      description={t('barbers.notFoundDescription')}
      action={
        <ButtonLink to={paths.barbers} variant="secondary">
          {t('barbers.allBarbers')}
        </ButtonLink>
      }
    />
  );
}

function BarberSkeleton() {
  const { t } = useI18n();
  return (
    <div
      role="status"
      aria-label={t('a11y.loading')}
      className="container-noir grid gap-12 pt-32 pb-20 md:pt-40 lg:grid-cols-12 lg:gap-16"
    >
      <Skeleton className="aspect-[4/5] rounded-md lg:col-span-5" />
      <div className="flex flex-col gap-6 lg:col-span-6 lg:col-start-7 lg:pt-10">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-16 w-3/4" />
        <Skeleton className="h-24 w-full" />
        <SkeletonText lines={4} />
      </div>
    </div>
  );
}
