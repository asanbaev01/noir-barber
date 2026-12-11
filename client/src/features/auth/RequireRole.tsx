import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import type { Role } from '@noir/shared';
import { paths } from '@/app/paths';
import { ButtonLink } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/States';
import { useI18n } from '@/i18n';
import { homeOf, useSession } from './session';

/**
 * Route guard. The server enforces every permission on its own (token + custom claims); this only
 * keeps people out of screens they cannot use and sends guests to sign in, returning them afterwards.
 */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { status, user } = useSession();
  const { t } = useI18n();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status" aria-live="polite">
        <Spinner />
        <span className="sr-only">{t('states.loading')}</span>
      </div>
    );
  }
  if (status === 'anonymous' || !user) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`${paths.login}?next=${encodeURIComponent(next)}`} replace />;
  }
  if (!roles.includes(user.role)) {
    return (
      <div className="container-noir flex min-h-dvh items-center justify-center py-24">
        <EmptyState
          icon={<ShieldAlert />}
          title={t('auth.forbidden.title')}
          description={t('auth.forbidden.text')}
          action={<ButtonLink to={homeOf(user.role)}>{t('auth.forbidden.action')}</ButtonLink>}
        />
      </div>
    );
  }
  return <>{children}</>;
}
