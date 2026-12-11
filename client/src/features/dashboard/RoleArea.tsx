import { Bell, Inbox } from 'lucide-react';
import { Link, Outlet, useNavigate } from 'react-router';
import type { Role } from '@noir/shared';
import { EmptyState } from '@/components/ui/States';
import { useMarkNotificationsRead, useNotifications } from '@/features/account/api';
import { RequireRole } from '@/features/auth/RequireRole';
import { homeOf, useSession } from '@/features/auth/session';
import { useI18n } from '@/i18n';
import { DashboardLayout } from '@/layouts/dashboard/DashboardLayout';
import { cn } from '@/lib/cn';

/** Guarded dashboard shell for one role: real user, sign-out and in-app notifications. */
export function RoleArea({ role }: { role: Role }) {
  return (
    <RequireRole roles={[role]}>
      <RoleShell role={role} />
    </RequireRole>
  );
}

function RoleShell({ role }: { role: Role }) {
  const { user, signOut } = useSession();
  const navigate = useNavigate();
  const notifications = useNotifications(Boolean(user));
  const markRead = useMarkNotificationsRead();
  const unread = notifications.data?.filter((n) => !n.read).length ?? 0;

  return (
    <DashboardLayout
      role={role}
      basePath={homeOf(role)}
      userName={user?.name ?? ''}
      onSignOut={() => {
        void signOut().then(() => navigate('/', { replace: true }));
      }}
      unreadCount={unread}
      onNotificationsOpen={() => {
        if (unread) markRead.mutate();
      }}
      notifications={<NotificationList items={notifications.data} loading={notifications.isLoading} />}
    >
      <Outlet />
    </DashboardLayout>
  );
}

function NotificationList({ items, loading }: { items: ReturnType<typeof useNotifications>['data']; loading: boolean }) {
  const { t, l, formatDate } = useI18n();
  if (loading) return <p className="p-6 text-muted">{t('states.loading')}</p>;
  if (!items?.length)
    return (
      <EmptyState
        compact
        icon={<Inbox />}
        className="my-auto"
        title={t('notifications.emptyTitle')}
        description={t('notifications.emptyText')}
      />
    );
  return (
    <ul className="flex-1 divide-y divide-line-soft overflow-y-auto">
      {items.map((n) => {
        const content = (
          <div className="flex gap-4 px-6 py-5">
            <Bell aria-hidden className={cn('mt-1 size-4 shrink-0', n.read ? 'text-faint' : 'text-gold')} />
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-[0.95rem] text-ivory">{l(n.title)}</span>
              <span className="text-[0.85rem] leading-relaxed text-muted">{l(n.body)}</span>
              <time className="text-[0.75rem] text-faint" dateTime={n.createdAt}>
                {formatDate(n.createdAt, {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                  hourCycle: 'h23',
                })}
              </time>
            </div>
          </div>
        );
        return (
          <li key={n.id}>
            {n.link ? (
              <Link to={n.link} className="block transition-colors hover:bg-white/3">
                {content}
              </Link>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
}
