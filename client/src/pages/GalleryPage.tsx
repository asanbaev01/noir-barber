import { useSearchParams } from 'react-router';
import { QueryState } from '@/components/data/QueryState';
import { PageHero } from '@/components/layout/PageHero';
import { Pagination } from '@/components/ui/Pagination';
import { useGallery } from '@/features/catalog/api';
import { GalleryGrid, GallerySkeleton } from '@/features/catalog/components/GalleryGrid';
import { useI18n } from '@/i18n';
import { ClosingCta } from './home/HomeSections';

const PAGE_SIZE = 24;

export default function GalleryPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const query = useGallery({ page, limit: PAGE_SIZE });

  return (
    <>
      <PageHero
        title={t('pages.gallery.title')}
        accent={t('pages.gallery.accent')}
        description={t('pages.gallery.description')}
      />
      <section aria-label={t('pages.gallery.title')} className="container-noir py-16 md:py-24">
        <QueryState
          query={query}
          headingAs="h2"
          skeleton={<GallerySkeleton count={9} />}
          isEmpty={(d) => d.data.length === 0}
          children={(d) => (
            <>
              <GalleryGrid items={d.data} />
              <Pagination
                className="mt-14"
                page={d.meta.page}
                pages={d.meta.pages}
                onChange={(p) => {
                  setParams(p === 1 ? {} : { page: String(p) });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        />
      </section>
      <ClosingCta />
    </>
  );
}
