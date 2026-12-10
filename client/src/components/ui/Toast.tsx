import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { transitions } from '@/lib/motion';

type ToastTone = 'success' | 'error' | 'info';

interface ToastInput {
  tone?: ToastTone;
  title?: string;
  description?: string;
  durationMs?: number;
}

interface ToastItem extends Omit<ToastInput, 'tone'> {
  id: number;
  tone: ToastTone;
}

interface ToastApi {
  show: (toast: ToastInput) => void;
  success: (description: string, title?: string) => void;
  error: (description: string, title?: string) => void;
  info: (description: string, title?: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

const icons = { success: CheckCircle2, error: AlertCircle, info: Info };
const accents = { success: 'text-success', error: 'text-danger', info: 'text-gold' };

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((x) => x.id !== id)), []);

  const show = useCallback(
    ({ tone = 'info', durationMs = 5000, ...rest }: ToastInput) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-3), { id, tone, durationMs, ...rest }]);
      if (durationMs > 0) window.setTimeout(() => dismiss(id), durationMs);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (description, title) => show({ tone: 'success', description, title }),
      error: (description, title) => show({ tone: 'error', description, title, durationMs: 8000 }),
      info: (description, title) => show({ tone: 'info', description, title }),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-3 p-4 sm:items-end sm:p-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon = icons[toast.tone];
            const title = toast.title ?? t(`toast.${toast.tone}`);
            return (
              <m.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: transitions.base }}
                exit={{ opacity: 0, y: 8, transition: transitions.quick }}
                role={toast.tone === 'error' ? 'alert' : 'status'}
                className="pointer-events-auto flex w-full max-w-sm items-start gap-3.5 rounded-md border border-line bg-noir-elevated/95 p-4 pr-3 shadow-lift backdrop-blur-xl"
              >
                <Icon aria-hidden className={cn('mt-0.5 size-[1.1rem] shrink-0 stroke-[1.5]', accents[toast.tone])} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="text-[0.88rem] font-semibold text-ivory">{title}</p>
                  {toast.description && <p className="text-[0.85rem] text-muted">{toast.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label={t('a11y.dismiss')}
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-ivory"
                >
                  <X className="size-3.5" />
                </button>
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
