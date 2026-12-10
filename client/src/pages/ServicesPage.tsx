import { useSearchParams } from 'react-router';
import type { CategoryDTO, ServiceDTO } from '@noir/shared';
import { QueryState } from '@/components/data/QueryState';
import { PageHero } from '@/components/layout/PageHero';
import { Reveal } from '@/components/motion/Reveal';
import { ChipGroup } from '@/components/ui/ChipGroup';
import { useCategories, useServices } from '@/features/catalog/api';
import { ServiceRow, ServiceRowsSkeleton } from '@/features/catalog/components/ServiceCards';
import { useI18n } from '@/i18n';
import { ClosingCta } from './home/HomeSections';

const ALL = 'all';

export default function ServicesPage() {
  const { t, l } = useI18n();
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? ALL;
  const categories = useCategories();
  const services = useServices(category === ALL ? {} : { category });

  const setCategory = (value: string) =>
    setParams(value === ALL ? {} : { category: value }, { replace: true, preventScrollReset: true });

  return (
    <>
      <PageHero
        title={t('pages.services.title')}
        accent={t('pages.services.accent')}
        description={t('pages.services.description')}
      >
        {categories.data && categories.data.length > 1 && (
          <ChipGroup
            label={t('services.filterLabel')}
            value={category}
            onChange={setCategory}
            options={[
              { value: ALL, label: t('services.allCategories') },
              ...categories.data.map((c) => ({ value: c.slug, label: l(c.name) })),
            ]}
          />
        )}
      </PageHero>

      <section aria-label={t('pages.services.title')} className="container-noir py-16 md:py-24">
        <QueryState
          query={services}
          headingAs="h2"
          skeleton={<ServiceRowsSkeleton />}
          isEmpty={(d) => d.data.length === 0}
          children={(d) =>
            category === ALL ? (
              <GroupedServices services={d.data} categories={categories.data ?? []} />
            ) : (
              <ul>
                {d.data.map((s) => (
                  <ServiceRow key={s.id} service={s} />
                ))}
              </ul>
            )
          }
        />
        <p className="mt-12 max-w-2xl text-[0.85rem] text-muted">{t('services.note')}</p>
      </section>

      <ClosingCta />
    </>
  );
}

/** Groups by category in the admin's category order; services without a known category go last. */
function GroupedServices({ services, categories }: { services: ServiceDTO[]; categories: CategoryDTO[] }) {
  const { l } = useI18n();
  const order = new Map(categories.map((c) => [c.id, c.order]));
  const groups = new Map<string, { name: ServiceDTO['category']['name']; items: ServiceDTO[] }>();
  for (const s of services) {
    const group = groups.get(s.category.id) ?? { name: s.category.name, items: [] };
    group.items.push(s);
    groups.set(s.category.id, group);
  }
  const sorted = [...groups.entries()].sort(([a], [b]) => (order.get(a) ?? 999) - (order.get(b) ?? 999));

  return (
    <div className="flex flex-col gap-20">
      {sorted.map(([id, group]) => (
        <Reveal key={id} as="section" className="grid gap-8 lg:grid-cols-12">
          <h2 className="font-display text-display-sm text-gold-light lg:col-span-3 lg:pt-7">{l(group.name)}</h2>
          <ul className="lg:col-span-9">
            {group.items.map((s) => (
              <ServiceRow key={s.id} service={s} />
            ))}
          </ul>
        </Reveal>
      ))}
    </div>
  );
}
