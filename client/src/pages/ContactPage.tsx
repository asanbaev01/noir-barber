import { ArrowRight, MapPinned } from 'lucide-react';
import { paths } from '@/app/paths';
import { QueryState } from '@/components/data/QueryState';
import { PageHero } from '@/components/layout/PageHero';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { Reveal } from '@/components/motion/Reveal';
import { buttonStyles, ButtonLink } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/Typography';
import { media } from '@/content/media';
import { useSettings } from '@/features/catalog/api';
import { ContactList, VisitSkeleton, WorkingHoursList } from '@/features/catalog/components/VisitInfo';
import { useI18n } from '@/i18n';

/**
 * Contact details come from the business settings only. There is deliberately no contact form:
 * the API has no message endpoint, and a form that cannot deliver would be a nonfunctional button.
 */
export default function ContactPage() {
  const { t } = useI18n();
  const query = useSettings();
  const photo = media.contact;

  return (
    <>
      <PageHero
        title={t('pages.contact.title')}
        accent={t('pages.contact.accent')}
        description={t('pages.contact.description')}
      />
      <section aria-label={t('pages.contact.title')} className="container-noir py-16 md:py-24">
        <QueryState
          query={query}
          headingAs="h2"
          skeleton={
            <div className="grid gap-14 lg:grid-cols-2">
              <VisitSkeleton />
              <VisitSkeleton />
            </div>
          }
          children={(settings) => (
            <div className="grid gap-16 lg:grid-cols-12 lg:gap-20">
              <Reveal className="flex flex-col gap-10 lg:col-span-6">
                <SectionHeading
                  as="h2"
                  size="md"
                  eyebrow={t('home.location.eyebrow')}
                  title={t('contact.reachTitle')}
                  accent={t('contact.reachAccent')}
                />
                <ContactList settings={settings} />
                <div className="flex flex-col gap-3 xs:flex-row">
                  <ButtonLink to={paths.book} rightIcon={<ArrowRight className="size-4" />}>
                    {t('actions.book')}
                  </ButtonLink>
                  {settings.mapUrl && (
                    <a
                      href={settings.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonStyles({ variant: 'secondary' })}
                    >
                      <MapPinned aria-hidden className="size-4" />
                      {t('contact.openMap')}
                      <span className="sr-only">({t('a11y.opensInNewTab')})</span>
                    </a>
                  )}
                </div>
              </Reveal>
              <Reveal delay={0.1} className="flex flex-col gap-10 lg:col-span-5 lg:col-start-8">
                <SectionHeading
                  as="h2"
                  size="md"
                  eyebrow={t('home.hours.eyebrow')}
                  title={t('home.hours.title')}
                  accent={t('home.hours.accent')}
                />
                <WorkingHoursList settings={settings} />
              </Reveal>
            </div>
          )}
        />
      </section>
      {photo && (
        <div className="container-noir pb-24">
          <Picture asset={photo} decorative sizes="100vw" className="aspect-[21/9] rounded-md border border-line-soft" />
          <ImageCredit asset={photo} className="mt-3" />
        </div>
      )}
    </>
  );
}
