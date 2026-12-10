import { createContext, useContext } from 'react';
import type { Locale } from '@noir/shared';
import type { TranslateParams, TranslationKey } from './types';

export interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Typed translation. */
  t: (key: TranslationKey, params?: TranslateParams) => string;
  /** Translation for keys that arrive at runtime (validation codes from Zod / API). Falls back to `fallback` or the key. */
  tDynamic: (key: string, params?: TranslateParams, fallback?: string) => string;
  formatPrice: (amount: number, currency?: string) => string;
  formatDate: (date: Date | string | number, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  /** BCP-47 tag of the active locale. */
  intl: string;
}

export const I18nContext = createContext<I18nValue | null>(null);

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
