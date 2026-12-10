import { LOCALE_META, type Locale } from '@noir/shared';
import type { Dictionary, TranslateParams } from './types';

export function lookup(dict: Dictionary, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof node === 'string' ? node : undefined;
}

const PLURAL_BLOCK = /\{(\w+),\s*plural,\s*((?:[a-z]+\s*\{[^{}]*\}\s*)+)\}/g;
const PLURAL_OPTION = /([a-z]+)\s*\{([^{}]*)\}/g;

/** Interpolates {name} placeholders and ICU-lite plural blocks. */
export function formatMessage(message: string, locale: Locale, params?: TranslateParams): string {
  if (!params) return message;
  const intl = LOCALE_META[locale].intl;
  const rules = new Intl.PluralRules(intl);
  const numberFmt = new Intl.NumberFormat(intl);

  const withPlurals = message.replace(PLURAL_BLOCK, (_, name: string, body: string) => {
    const raw = params[name];
    const n = typeof raw === 'number' ? raw : Number(raw);
    const options = new Map<string, string>();
    for (const m of body.matchAll(PLURAL_OPTION)) options.set(m[1]!, m[2]!);
    const chosen = options.get(rules.select(n)) ?? options.get('other') ?? '';
    return chosen.replace(/#/g, numberFmt.format(n));
  });

  return withPlurals.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    if (value === undefined) return match;
    return typeof value === 'number' ? numberFmt.format(value) : value;
  });
}

/** Money display, e.g. "1 500 сом" / "1,500 som". Uses the dictionary word for known currencies. */
export function formatPrice(amount: number, locale: Locale, currency: string, currencyWord?: string): string {
  const intl = LOCALE_META[locale].intl;
  if (currencyWord) {
    return `${new Intl.NumberFormat(intl, { maximumFractionDigits: 2 }).format(amount)} ${currencyWord}`;
  }
  return new Intl.NumberFormat(intl, { style: 'currency', currency }).format(amount);
}
