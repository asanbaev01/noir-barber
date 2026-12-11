import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion, MotionConfig } from 'framer-motion';
import { ToastProvider } from '@/components/ui/Toast';
import { SessionProvider } from '@/features/auth/session';
import { I18nProvider } from '@/i18n';
import { ApiError, isUnavailable } from '@/services/http';

const loadMotionFeatures = () => import('@/lib/motion-features').then((m) => m.default);

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        // Unreachable API: one quick retry, then show the state. Client errors (4xx): never. Other 5xx: twice.
        retry: (count, error) => {
          if (isUnavailable(error)) return count < 1;
          return !(error instanceof ApiError && error.status < 500) && count < 2;
        },
      },
      mutations: { retry: false },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={client}>
      <I18nProvider>
        {/* "user": honours prefers-reduced-motion for every Framer animation */}
        <LazyMotion features={loadMotionFeatures} strict>
          <MotionConfig reducedMotion="user">
            <ToastProvider>
              <SessionProvider>{children}</SessionProvider>
            </ToastProvider>
          </MotionConfig>
        </LazyMotion>
      </I18nProvider>
    </QueryClientProvider>
  );
}
