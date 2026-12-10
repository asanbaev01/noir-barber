import type { ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import type { Locale } from '@noir/shared';
import { ToastProvider } from '@/components/ui/Toast';
import { I18nProvider } from '@/i18n';

export function Wrapper({ children, locale }: { children: ReactNode; locale?: Locale }) {
  return (
    <I18nProvider initialLocale={locale}>
      <ToastProvider>{children}</ToastProvider>
    </I18nProvider>
  );
}

/** Renders inside i18n + toast providers and a memory router (for components that use <Link>). */
export function renderUI(ui: ReactElement, { locale, path = '/' }: { locale?: Locale; path?: string } = {}) {
  const router = createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [path] });
  return render(
    <Wrapper locale={locale}>
      <RouterProvider router={router} />
    </Wrapper>,
  );
}
