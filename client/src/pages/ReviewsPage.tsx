import { Star } from 'lucide-react';
import { useSearchParams } from 'react-router';
import type { ReviewSummaryDTO } from '@noir/shared';
import { paths } from '@/app/paths';
import { QueryState } from '@/components/data/QueryState';
import { PageHero } from '@/components/layout/PageHero';
import { Rating } from '@/components/ui/Avatar';
import { ButtonLink } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBarbers, useReviews, useReviewSummary } from '@/features/catalog/api';
import { ReviewCard, ReviewCardsSkeleton } from '@/features/catalog/components/ReviewCard';
import { useI18n } from '@/i18n';
import { NoReviewsYet } from './home/HomeSections';

const PAGE_SIZE = 12;

export default function ReviewsPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const barber = params.get('barber') ?? undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const reviews = useReviews({ barber, page, limit: PAGE_SIZE });
  const summary = useReviewSummary(barber);
  const barbers = useBarbers();

  const update = (next: { barber?: string; page?: number }) => {
    const p = new URLSearchParams();
    const b = 'barber' in next ? next.barber : barber;
    if (b) p.set('barber', b);
    if (next.page && next.page > 1) p.set('page', String(next.page));
    setParams(p, { preventScrollReset: true });
  };

  return (
    <>
      <PageHero
        title={t('pages.reviews.title')}
        accent={t('pages.reviews.accent')}
        description={t('pages.reviews.description')}
      />

      <section aria-label={t('pages.reviews.title')} className="container-noir grid gap-12 py-16 md:py-24 lg:grid-cols-12">
        <aside className="flex flex-col gap-8 lg:col-span-4">
          <QueryState
            query={summary}
            compact
            headingAs="h2"
            skeleton={<Skeleton className="h-56 w-full rounded-md" />}
            children={(s) => <SummaryCard summary={s} />}
          />
          {barbers.data && barbers.data.data.length > 0 && (
            <Field label={t('reviews.filterBarber')}>
              {(control) => (
                <Select {...control} value={barber ?? ''} onChange={(e) => update({ barber: e.target.value || undefined })}>
                  <option value="">{t('reviews.allBarbers')}</option>
                  {barbers.data.data.map((b) => (
                    <option key={b.id} value={b.slug}>
                      {b.fullName}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          <div className="flex flex-col gap-4 rounded-md border border-line-soft p-6">
            <h2 className="font-display text-2xl text-ivory">{t('reviews.howTitle')}</h2>
            <p className="text-[0.9rem] leading-relaxed text-muted">{t('reviews.howText')}</p>
            <ButtonLink to={paths.login} variant="link" className="self-start">
              {t('nav.login')}
            </ButtonLink>
          </div>
        </aside>

        <div className="lg:col-span-8">
          <QueryState
            query={reviews}
            headingAs="h2"
            skeleton={<ReviewCardsSkeleton count={4} />}
            isEmpty={(d) => d.data.length === 0}
            empty={<NoReviewsYet />}
            children={(d) => (
              <>
                <div className="grid gap-6 md:grid-cols-2">
                  {d.data.map((r) => (
                    <ReviewCard key={r.id} review={r} />
                  ))}
                </div>
                <Pagination className="mt-12" page={d.meta.page} pages={d.meta.pages} onChange={(p) => update({ page: p })} />
              </>
            )}
          />
        </div>
      </section>
    </>
  );
}

function SummaryCard({ summary }: { summary: ReviewSummaryDTO }) {
  const { t, formatNumber } = useI18n();
  const max = Math.max(1, ...summary.distribution);
  return (
    <div className="flex flex-col gap-6 rounded-md border border-line-soft bg-noir-surface p-7">
      <div className="flex items-end gap-4">
        <p className="font-display text-6xl leading-none text-ivory tabular">
          {summary.average === null ? '—' : formatNumber(summary.average, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
        </p>
        <div className="flex flex-col gap-1.5 pb-1">
          {summary.average !== null && <Rating value={summary.average} size="sm" />}
          <span className="text-[0.8rem] text-muted">{t('common.reviewsCount', { count: summary.count })}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2" aria-label={t('reviews.distribution')}>
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = summary.distribution[stars - 1] ?? 0;
          return (
            <li key={stars} className="flex items-center gap-3 text-[0.8rem] text-muted">
              <span className="flex w-8 items-center gap-1 tabular">
                {stars} <Star aria-hidden className="size-3 fill-gold text-gold" />
              </span>
              <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/6">
                <span className="block h-full rounded-full bg-gold" style={{ width: `${(count / max) * 100}%` }} />
              </span>
              <span className="w-8 text-right tabular">{count}</span>
              <span className="sr-only">{t('reviews.starsRow', { stars, count })}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
