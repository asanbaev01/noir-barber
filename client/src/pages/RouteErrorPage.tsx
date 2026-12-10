import { isRouteErrorResponse, useRouteError } from 'react-router';
import { paths } from '@/app/paths';
import { Logo } from '@/components/brand/Logo';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/States';
import { useI18n } from '@/i18n';
import { lazy, Suspense } from 'react';

const NotFoundPage = lazy(() => import('./NotFoundPage'));

/** Router-level error boundary: a failed lazy chunk or a render error never shows a blank screen. */
export default function RouteErrorPage() {
  const { t } = useI18n();
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404)
    return (
      <Suspense fallback={null}>
        <NotFoundPage />
      </Suspense>
    );
  if (import.meta.env.DEV) console.error(error);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 px-6">
      <Logo />
      <ErrorState onRetry={() => window.location.reload()} />
      <ButtonLink to={paths.home} variant="link">
        {t('states.goHome')}
      </ButtonLink>
    </div>
  );
}
