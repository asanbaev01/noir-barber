import { QueryState } from '@/components/data/QueryState';
import { PageHero } from '@/components/layout/PageHero';
import { RevealGroup, RevealItem } from '@/components/motion/Reveal';
import { useBarbers } from '@/features/catalog/api';
import { BarberCard, BarberCardsSkeleton } from '@/features/catalog/components/BarberCard';
import { useI18n } from '@/i18n';
import { ClosingCta } from './home/HomeSections';

export default function BarbersPage() {
  const { t } = useI18n();
  const query = useBarbers();
  return (
    <>
      <PageHero
        title={t('pages.barbers.title')}
        accent={t('pages.barbers.accent')}
        description={t('pages.barbers.description')}
      />
      <section aria-label={t('pages.barbers.title')} className="container-noir py-16 md:py-24">
        <QueryState
          query={query}
          headingAs="h2"
          skeleton={<BarberCardsSkeleton count={8} />}
          isEmpty={(d) => d.data.length === 0}
          children={(d) => (
            <RevealGroup className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {d.data.map((barber) => (
                <RevealItem key={barber.id}>
                  <BarberCard barber={barber} />
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        />
      </section>
      <ClosingCta />
    </>
  );
}
