import { useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import { Menu, UserRound, X } from 'lucide-react';
import { primaryNav, paths } from '@/app/paths';
import { Logo } from '@/components/brand/Logo';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ButtonLink } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { homeOf, useSession } from '@/features/auth/session';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

function useScrolled(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

export function SiteHeader() {
  const { t } = useI18n();
  const session = useSession();
  const accountHref = session.user ? homeOf(session.user.role) : paths.login;
  const accountLabel = session.user ? t('nav.account') : t('nav.login');
  const scrolled = useScrolled();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ease-(--ease-luxe)',
        scrolled
          ? 'glass border-b border-line-soft'
          : 'border-b border-transparent bg-gradient-to-b from-noir-bg/70 to-transparent',
      )}
    >
      <div
        className={cn(
          'container-noir flex items-center justify-between gap-6 transition-[height] duration-500',
          scrolled ? 'h-18' : 'h-22',
        )}
      >
        <Logo size="sm" />

        <nav aria-label={t('nav.primary')} className="hidden lg:block">
          <ul className="flex items-center gap-9">
            {primaryNav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'group relative py-2 text-[0.72rem] font-semibold tracking-[0.2em] uppercase transition-colors duration-300',
                      isActive ? 'text-gold-light' : 'text-ivory/75 hover:text-ivory',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {t(item.key)}
                      <span
                        aria-hidden
                        className={cn(
                          'absolute -bottom-0.5 left-1/2 h-px -translate-x-1/2 bg-gold transition-[width] duration-500 ease-(--ease-luxe)',
                          isActive ? 'w-full' : 'w-0 group-hover:w-full',
                        )}
                      />
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 md:gap-4">
          <LanguageSwitcher className="hidden sm:flex" />
          <span aria-hidden className="hidden h-5 w-px bg-line-soft sm:block" />
          <NavLink
            to={accountHref}
            aria-label={accountLabel}
            title={accountLabel}
            className="hidden size-10 items-center justify-center rounded-full text-ivory/80 transition-colors hover:bg-white/6 hover:text-ivory md:inline-flex"
          >
            <UserRound className="size-[1.15rem] stroke-[1.5]" />
          </NavLink>
          <ButtonLink to={paths.book} size="sm" className="hidden md:inline-flex">
            {t('nav.book')}
          </ButtonLink>
          <IconButton
            label={t('a11y.openMenu')}
            icon={<Menu />}
            onClick={() => setMenuOpen(true)}
            className="lg:hidden"
            aria-expanded={menuOpen}
          />
        </div>
      </div>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const session = useSession();
  return (
    <Sheet open={open} onClose={onClose} label={t('nav.primary')} className="grain">
      {/* Any link inside closes the menu as it navigates. */}
      <div className="relative z-10 flex h-full flex-col" onClick={(e) => (e.target as HTMLElement).closest('a') && onClose()}>
        <div className="flex h-22 items-center justify-between px-6">
          <Logo size="sm" />
          <IconButton label={t('a11y.closeMenu')} icon={<X />} onClick={onClose} />
        </div>
        <nav aria-label={t('nav.primary')} className="flex-1 overflow-y-auto px-6 pt-6">
          <ul className="flex flex-col">
            {[{ to: paths.home, key: 'nav.home' as const }, ...primaryNav].map((item, i) => (
              <li key={item.to} className="border-b border-line-soft">
                <NavLink
                  to={item.to}
                  end={item.to === paths.home}
                  className={({ isActive }) =>
                    cn(
                      'flex items-baseline gap-5 py-4 font-display text-[2rem] leading-none transition-colors',
                      isActive ? 'text-gold-light' : 'text-ivory hover:text-gold-light',
                    )
                  }
                >
                  <span className="w-6 font-sans text-[0.65rem] font-semibold tracking-[0.2em] text-gold tabular">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {t(item.key)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col gap-4 border-t border-line-soft px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <LanguageSwitcher variant="full" />
          <div className="grid grid-cols-2 gap-3">
            <ButtonLink to={session.user ? homeOf(session.user.role) : paths.login} variant="secondary">
              {session.user ? t('nav.account') : t('nav.login')}
            </ButtonLink>
            <ButtonLink to={paths.book}>{t('nav.book')}</ButtonLink>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
