import { useEffect, useId, useRef, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { IconButton } from './IconButton';

/** Shared native <dialog> behaviour: modal focus trap, Escape, backdrop click, scroll lock, focus return. */
export function useModalDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      lastFocus.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
      document.documentElement.style.overflow = 'hidden';
      // Content mounts in the same commit; move focus to the preferred control if one is marked.
      requestAnimationFrame(() => dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const onClosed = () => {
      document.documentElement.style.overflow = '';
      lastFocus.current?.focus?.();
    };
    dialog.addEventListener('close', onClosed);
    return () => dialog.removeEventListener('close', onClosed);
  }, []);

  useEffect(
    () => () => {
      document.documentElement.style.overflow = '';
    },
    [],
  );

  const dialogProps = {
    ref,
    onCancel: (e: SyntheticEvent) => {
      e.preventDefault();
      onClose();
    },
    onMouseDown: (e: MouseEvent<HTMLDialogElement>) => {
      if (e.target === e.currentTarget) onClose();
    },
  };
  return dialogProps;
}

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Role "alertdialog" for confirmations that interrupt the user. */
  alert?: boolean;
}

const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

export function Dialog({ open, onClose, title, description, children, footer, size = 'md', alert }: DialogProps) {
  const { t } = useI18n();
  const id = useId();
  const props = useModalDialog(open, onClose);

  return (
    <dialog
      {...props}
      role={alert ? 'alertdialog' : undefined}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      className={cn(
        'm-auto w-[calc(100%-2rem)] rounded-md border border-line bg-noir-elevated p-0 text-ivory shadow-lift backdrop:bg-transparent',
        'translate-y-3 opacity-0 transition-[opacity,translate,overlay,display] transition-discrete duration-400 ease-(--ease-luxe)',
        'open:translate-y-0 open:opacity-100 starting:open:translate-y-3 starting:open:opacity-0',
        widths[size],
      )}
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <header className="flex items-start justify-between gap-6 border-b border-line-soft px-6 pt-6 pb-5 md:px-8">
            <div className="flex flex-col gap-1.5">
              <h2 id={`${id}-title`} className="font-display text-display-sm text-ivory">
                {title}
              </h2>
              {description && (
                <p id={`${id}-desc`} className="text-[0.9rem] text-muted">
                  {description}
                </p>
              )}
            </div>
            <IconButton label={t('a11y.close')} icon={<X />} size="sm" onClick={onClose} className="-mt-1 -mr-2" />
          </header>
          {children && <div className="overflow-y-auto px-6 py-6 md:px-8">{children}</div>}
          {footer && (
            <footer className="flex flex-col-reverse gap-3 border-t border-line-soft px-6 py-5 sm:flex-row sm:flex-wrap sm:justify-end md:px-8">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}

/** Required before every destructive action (cancel appointment, delete service, …). */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  destructive,
  loading,
}: ConfirmDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      alert
      size="sm"
      title={title ?? t('dialog.confirmTitle')}
      description={description ?? (destructive ? t('dialog.irreversible') : undefined)}
      footer={
        <>
          {/* Destructive confirmations start on the safe choice. */}
          <Button variant="ghost" onClick={onClose} disabled={loading} data-autofocus={destructive || undefined}>
            {/* “Cancel” next to “Cancel booking” is ambiguous (especially in ky/ru): the safe choice says “Back”. */}
            {destructive ? t('actions.back') : t('actions.cancel')}
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel ?? t('actions.confirm')}
          </Button>
        </>
      }
    />
  );
}

interface SheetProps {
  open: boolean;
  onClose: () => void;
  label: string;
  side?: 'left' | 'right';
  children: ReactNode;
  className?: string;
}

/** Full-height side drawer (mobile navigation, filters). */
export function Sheet({ open, onClose, label, side = 'right', children, className }: SheetProps) {
  const props = useModalDialog(open, onClose);
  return (
    <dialog
      {...props}
      aria-label={label}
      className={cn(
        'fixed inset-y-0 m-0 h-dvh max-h-none w-[min(24rem,100vw)] max-w-none border-line bg-noir-bg p-0 text-ivory',
        side === 'right' ? 'right-0 left-auto border-l' : 'left-0 border-r',
        'transition-[translate,overlay,display] transition-discrete duration-500 ease-(--ease-luxe)',
        side === 'right'
          ? 'translate-x-full open:translate-x-0 starting:open:translate-x-full'
          : '-translate-x-full open:translate-x-0 starting:open:-translate-x-full',
        className,
      )}
    >
      {open && children}
    </dialog>
  );
}
