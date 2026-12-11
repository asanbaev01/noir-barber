import { useState, type ReactElement, type ReactNode } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import type { Locale } from '@noir/shared';
import { ToastProvider } from '@/components/ui/Toast';
import { SessionContext, SessionProvider, type SessionValue } from '@/features/auth/session';
import { I18nProvider } from '@/i18n';

/** Fresh query cache per render; no retries so error states appear immediately. */
export function Wrapper({ children, locale, session }: { children: ReactNode; locale?: Locale; session?: SessionValue }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale={locale}>
        <ToastProvider>
          {session ? (
            <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
          ) : (
            <SessionProvider>{children}</SessionProvider>
          )}
        </ToastProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

/** Renders inside query + i18n + toast providers and a memory router (for components that use <Link>). */
export function renderUI(ui: ReactElement, { locale, path = '/' }: { locale?: Locale; path?: string } = {}) {
  const router = createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [path] });
  return render(
    <Wrapper locale={locale}>
      <RouterProvider router={router} />
    </Wrapper>,
  );
}

/** Simulates the current state of the project: no API server behind the /api proxy (gateway error, HTML body). */
export function apiDown() {
  return () =>
    Promise.resolve(new Response('<html>Bad Gateway</html>', { status: 502, headers: { 'Content-Type': 'text/html' } }));
}

/** Routes /api requests to test fixtures by path; anything unknown answers 404 with an API error body. */
export function apiRoutes(table: Record<string, unknown>) {
  return (input: RequestInfo | URL) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const body = table[url.pathname.replace(/^\/api/, '')];
    if (body === undefined)
      return Promise.resolve(Response.json({ error: { code: 'NOT_FOUND', message: 'Not found' } }, { status: 404 }));
    return Promise.resolve(Response.json(body));
  };
}

/** A signed-in session for tests (no Firebase involved). */
export function fakeSession(user: SessionValue['user']): SessionValue {
  const noop = () => Promise.resolve();
  return {
    status: user ? 'authenticated' : 'anonymous',
    user,
    available: true,
    signIn: () => Promise.reject(new Error('not in tests')),
    register: () => Promise.reject(new Error('not in tests')),
    signOut: noop,
    refresh: noop,
    sendPasswordReset: noop,
  };
}
