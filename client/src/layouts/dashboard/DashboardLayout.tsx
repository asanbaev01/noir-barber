import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ArrowLeft, Bell, Inbox, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import type { Role } from '@noir/shared';
import { paths } from '@/app/paths';
import { Logo } from '@/components/brand/Logo';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Avatar } from '@/components/ui/Avatar';
import { Sheet } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { EmptyState } from '@/components/ui/States';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { dashboardNav, type DashNavGroup } from './nav';

const COLLAPSE_KEY = 'noir.sidebar.collapsed';

function readCollapsed() {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

interface Props {
  role: Role;
  /** Base URL of this dashboard, e.g. "/admin" (Phase 5+) or the styleguide preview path. */
  basePath: string;
  userName: string;
  children: ReactNode;
  /** Real session: shows a sign-out button. */
  onSignOut?: () => void;
  /** Content of the notifications panel (the preview uses the empty state). */
  notifications?: ReactNode;
  unreadCount?: number;
  onNotificationsOpen?: () => void;
}

/** Shared shell for the customer, barber and admin dashboards. */
export function DashboardLayout({
  role,
  basePath,
  userName,
  children,
  onSignOut,
  notifications,
  unreadCount = 0,
  onNotificationsOpen,
}: Props) {
  const { t } = useI18n();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileNav, setMobileNav] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const groups = dashboardNav[role];

  function toggleCollapsed() {
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {
        /* preference only */
      }
      return !c;
    });
  }

  const current = groups
    .flatMap((g) => g.items)
    .find((i) => location.pathname.replace(/\/$/, '') === `${basePath}${i.segment ? `/${i.segment}` : ''}`);

  return (
    <div className="flex min-h-dvh bg-noir-bg">
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line-soft bg-noir-surface/60 transition-[width] duration-500 ease-(--ease-luxe) lg:flex',
          collapsed ? 'w-20' : 'w-72',
        )}
      >
        <div
          className={cn(
            'flex h-20 items-center border-b border-line-soft',
            collapsed ? 'justify-center' : 'justify-between px-6',
          )}
        >
          {collapsed ? (
            <Link to="/" aria-label={t('dashboard.backToSite')} className="font-display text-2xl tracking-[0.1em] text-gold">
              N
            </Link>
          ) : (
            <Logo size="sm" />
          )}
        </div>
        <SidebarNav groups={groups} basePath={basePath} collapsed={collapsed} />
        <div className={cn('border-t border-line-soft p-3', collapsed && 'flex justify-center')}>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? t('dashboard.expand') : t('dashboard.collapse')}
            title={collapsed ? t('dashboard.expand') : t('dashboard.collapse')}
            className="flex h-10 w-full items-center gap-3 rounded-sm px-3 text-[0.8rem] text-muted transition-colors hover:bg-white/4 hover:text-ivory"
          >
            {collapsed ? (
              <PanelLeftOpen className="mx-auto size-4 stroke-[1.5]" />
            ) : (
              <PanelLeftClose className="size-4 stroke-[1.5]" />
            )}
            {!collapsed && t('dashboard.collapse')}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line-soft px-4 md:h-20 md:px-8">
          <IconButton label={t('a11y.openMenu')} icon={<Menu />} onClick={() => setMobileNav(true)} className="-ml-2 lg:hidden" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="eyebrow hidden text-[0.6rem] text-muted md:block">{t(`dashboard.roles.${role}`)}</span>
            <h1 className="truncate font-display text-[1.6rem] leading-tight text-ivory md:text-[1.9rem]">
              {current ? t(current.label) : t(`dashboard.roles.${role}`)}
            </h1>
          </div>
          <LanguageSwitcher className="hidden sm:flex" />
          <div className="relative">
            <IconButton
              label={unreadCount ? `${t('a11y.notifications')} (${unreadCount})` : t('a11y.notifications')}
              icon={<Bell />}
              onClick={() => {
                setNotificationsOpen(true);
                onNotificationsOpen?.();
              }}
            />
            {unreadCount > 0 && (
              <span aria-hidden className="pointer-events-none absolute top-1.5 right-1.5 size-2 rounded-full bg-gold" />
            )}
          </div>
          <div className="ml-1 hidden items-center gap-3 border-l border-line-soft pl-4 md:flex">
            <Avatar name={userName} size="sm" ring />
            <div className="flex flex-col leading-tight">
              <span className="text-[0.85rem] text-ivory">{userName}</span>
              <span className="text-[0.7rem] text-muted">{t(`dashboard.roles.${role}`)}</span>
            </div>
          </div>
          {onSignOut && (
            <IconButton label={t('actions.signOut')} icon={<LogOut />} onClick={onSignOut} className="hidden md:inline-flex" />
          )}
        </header>

        <main id="main" className="flex-1 px-4 py-6 md:px-8 md:py-10">
          {children}
        </main>
      </div>

      <Sheet open={mobileNav} onClose={() => setMobileNav(false)} label={t('nav.primary')} side="left">
        <div className="flex h-full flex-col" onClick={(e) => (e.target as HTMLElement).closest('a') && setMobileNav(false)}>
          <div className="flex h-16 items-center justify-between border-b border-line-soft px-5">
            <Logo size="sm" />
            <IconButton label={t('a11y.closeMenu')} icon={<X />} onClick={() => setMobileNav(false)} />
          </div>
          <SidebarNav groups={groups} basePath={basePath} collapsed={false} />
          <div className="flex flex-col gap-4 border-t border-line-soft p-5">
            <LanguageSwitcher variant="full" />
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="flex h-11 items-center gap-3 rounded-sm px-3 text-[0.9rem] text-muted transition-colors hover:bg-white/4 hover:text-ivory"
              >
                <LogOut aria-hidden className="size-4 stroke-[1.5]" />
                {t('actions.signOut')}
              </button>
            )}
          </div>
        </div>
      </Sheet>

      <Sheet open={notificationsOpen} onClose={() => setNotificationsOpen(false)} label={t('a11y.notifications')}>
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-line-soft px-6 md:h-20">
            <h2 className="font-display text-2xl">{t('a11y.notifications')}</h2>
            <IconButton label={t('a11y.close')} icon={<X />} onClick={() => setNotificationsOpen(false)} />
          </div>
          {notifications ?? <EmptyState compact icon={<Inbox />} className="my-auto" />}
        </div>
      </Sheet>
    </div>
  );
}

function SidebarNav({ groups, basePath, collapsed }: { groups: DashNavGroup[]; basePath: string; collapsed: boolean }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t('nav.primary')} className="flex-1 overflow-y-auto px-3 py-6">
      {groups.map((group) => (
        <div key={group.label} className="mb-6 last:mb-0">
          {!collapsed && groups.length > 1 && (
            <p className="mb-2 px-3 text-[0.6rem] font-semibold tracking-[0.24em] text-faint uppercase">{t(group.label)}</p>
          )}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const to = `${basePath}${item.segment ? `/${item.segment}` : ''}`;
              return (
                <li key={item.segment || 'index'}>
                  <NavLink
                    to={to}
                    end
                    title={collapsed ? t(item.label) : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex h-11 items-center gap-3.5 rounded-sm px-3 text-[0.875rem] transition-colors duration-300',
                        collapsed && 'justify-center px-0',
                        isActive ? 'bg-gold/10 text-gold-light' : 'text-ivory/70 hover:bg-white/4 hover:text-ivory',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span aria-hidden className="absolute top-2.5 bottom-2.5 left-0 w-px bg-gold" />}
                        <Icon aria-hidden className="size-[1.1rem] shrink-0 stroke-[1.5]" />
                        <span className={cn(collapsed && 'sr-only')}>{t(item.label)}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <Link
        to={paths.home}
        className={cn(
          'mt-4 flex h-10 items-center gap-3 rounded-sm px-3 text-[0.8rem] text-muted transition-colors hover:text-gold-light',
          collapsed && 'justify-center px-0',
        )}
      >
        <ArrowLeft aria-hidden className="size-4 stroke-[1.5]" />
        <span className={cn(collapsed && 'sr-only')}>{t('dashboard.backToSite')}</span>
      </Link>
    </nav>
  );
}
