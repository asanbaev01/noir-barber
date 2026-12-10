import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE, DEFAULT_TIMEZONE, LOCALE_META, isLocale, type Locale } from '@noir/shared';
import { I18nContext, type I18nValue } from './context';
import { formatMessage, formatPrice, lookup } from './format';
import { setRequestLocale } from '@/services/http';
import { dictionaries } from './dictionaries';
import { formatKyrgyzDate, hasNativeKyrgyzDates } from './kyDate';

export const LOCALE_STORAGE_KEY = 'noir.locale';

/** Chromium has no Kyrgyz date data; detect once and fall back to our CLDR-based formatter. */
const kyNative = hasNativeKyrgyzDates();

/**
 * The chosen language is a per-visitor preference, so localStorage is the right place
 * (it is not business data). Signed-in users get it on their profile in Phase 7.
 */
function readStoredLocale(): Locale | null {
  try {
    const v = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(v) ? v : null;
  } catch {
    return null;
  }
}

function storeLocale(locale: Locale) {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* storage unavailable (private mode): the choice lasts for this visit only */
  }
}

interface Props {
  children: ReactNode;
  initialLocale?: Locale;
  timeZone?: string;
}

export function I18nProvider({ children, initialLocale, timeZone = DEFAULT_TIMEZONE }: Props) {
  const [locale, setLocaleState] = useState<Locale>(() => initialLocale ?? readStoredLocale() ?? DEFAULT_LOCALE);

  useEffect(() => {
    document.documentElement.lang = locale;
    setRequestLocale(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    storeLocale(next);
  }, []);

  const value = useMemo<I18nValue>(() => {
    const dict = dictionaries[locale];
    const intl = LOCALE_META[locale].intl;

    const tDynamic: I18nValue['tDynamic'] = (key, params, fallback) => {
      const message = lookup(dict, key) ?? lookup(dictionaries.en, key);
      if (message === undefined) {
        if (import.meta.env.DEV && fallback === undefined) {
          console.warn(`[i18n] missing key "${key}"`);
        }
        return fallback ?? key;
      }
      return formatMessage(message, locale, params);
    };

    return {
      locale,
      setLocale,
      intl,
      t: (key, params) => tDynamic(key, params),
      tDynamic,
      formatPrice: (amount, currency = DEFAULT_CURRENCY) =>
        formatPrice(amount, locale, currency, lookup(dict, `common.currency.${currency}`)),
      formatDate: (date, options) =>
        locale === 'ky' && !kyNative
          ? formatKyrgyzDate(new Date(date), options, timeZone)
          : new Intl.DateTimeFormat(intl, { timeZone, ...options }).format(new Date(date)),
      formatNumber: (n, options) => new Intl.NumberFormat(intl, options).format(n),
      l: (text) => (text ? text[locale] || text.ky || text.ru || text.en || '' : ''),
    };
  }, [locale, setLocale, timeZone]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
