import type { en } from './locales/en';

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

/** Shape every language must implement (derived from the English dictionary). */
export type Dictionary = Widen<typeof en>;

type Paths<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Paths<T[K]>}`;
}[keyof T & string];

/** Every valid dotted key, e.g. "nav.home" or "pages.services.title". */
export type TranslationKey = Paths<Dictionary>;

export type TranslateParams = Record<string, string | number>;
