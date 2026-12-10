import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { paths, primaryNav } from '@/app/paths';
import { Logo, Monogram } from '@/components/brand/Logo';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ButtonLink } from '@/components/ui/Button';
import { useI18n } from '@/i18n';

/**
 * Footer. Address, phone, hours and socials come from the Settings document (Phase 4),
 * so nothing business-specific is hard-coded or invented here.
 */
export function SiteFooter() {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-line-soft bg-noir-bg">
      <Monogram className="pointer-events-none absolute -right-24 -bottom-24 size-[26rem] opacity-[0.05]" />
      <div className="container-noir relative py-16 md:py-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          <div className="flex flex-col gap-6 md:col-span-2 lg:col-span-5">
            <Logo size="md" className="self-start" />
            <p className="max-w-xs text-muted">{t('footer.tagline')}</p>
            <ButtonLink
              to={paths.book}
              variant="secondary"
              size="sm"
              className="self-start"
              rightIcon={<ArrowUpRight className="size-3.5" />}
            >
              {t('nav.book')}
            </ButtonLink>
          </div>

          <nav aria-label={t('footer.clubTitle')} className="lg:col-span-3">
            <h2 className="eyebrow mb-6">{t('footer.clubTitle')}</h2>
            <ul className="flex flex-col gap-3">
              {primaryNav.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="link-underline text-ivory/80 transition-colors hover:text-ivory">
                    {t(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-10 lg:col-span-4">
            <nav aria-label={t('footer.accountTitle')}>
              <h2 className="eyebrow mb-6">{t('footer.accountTitle')}</h2>
              <ul className="flex flex-col gap-3">
                <li>
                  <Link to={paths.login} className="link-underline text-ivory/80 hover:text-ivory">
                    {t('nav.login')}
                  </Link>
                </li>
                <li>
                  <Link to={paths.register} className="link-underline text-ivory/80 hover:text-ivory">
                    {t('nav.register')}
                  </Link>
                </li>
              </ul>
            </nav>
            <div>
              <h2 className="eyebrow mb-4">{t('language.label')}</h2>
              <LanguageSwitcher variant="full" className="max-w-sm" />
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-line-soft pt-8 text-[0.78rem] text-faint md:flex-row md:items-center md:justify-between">
          <p>{t('footer.rights', { year: String(year) })}</p>
          <p className="tracking-[0.3em] uppercase">{t('brand.city')}</p>
        </div>
      </div>
    </footer>
  );
}
