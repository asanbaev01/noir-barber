import { AlertTriangle, CloudOff } from 'lucide-react';
import { useI18n, type TranslationKey } from '@/i18n';
import type { AuthErrorKind } from './api';

const messages: Record<AuthErrorKind, TranslationKey> = {
  unavailable: 'auth.errors.unavailable',
  invalidCredentials: 'auth.errors.invalidCredentials',
  emailTaken: 'auth.errors.emailTaken',
  rateLimited: 'auth.errors.rateLimited',
  disabled: 'auth.errors.disabled',
  validation: 'auth.errors.validation',
  generic: 'auth.errors.generic',
};

/** Form-level error announced to screen readers. */
export function FormAlert({ kind }: { kind: AuthErrorKind }) {
  const { t } = useI18n();
  const Icon = kind === 'unavailable' ? CloudOff : AlertTriangle;
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-sm border border-danger/35 bg-danger/8 px-4 py-3.5 text-[0.88rem] text-ivory/90"
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
      <p>{t(messages[kind])}</p>
    </div>
  );
}
