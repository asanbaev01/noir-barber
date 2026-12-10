/** Supported UI languages. Kyrgyz is the default for NOIR. */
export const LOCALES = ['ky', 'ru', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ky';

export interface LocaleMeta {
  /** Native name shown in the language switcher. */
  nativeName: string;
  /** Short label for compact switchers. */
  short: string;
  /** BCP-47 tag used for Intl formatting. */
  intl: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  ky: { nativeName: 'Кыргызча', short: 'KG', intl: 'ky-KG' },
  ru: { nativeName: 'Русский', short: 'RU', intl: 'ru-RU' },
  en: { nativeName: 'English', short: 'EN', intl: 'en-GB' },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** A string that exists in every supported language (content stored in the database). */
export type LocalizedText = Record<Locale, string>;
