import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LOCALES, V } from '@noir/shared';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { dictionaries } from './dictionaries';
import { formatMessage, formatPrice, lookup } from './format';
import { I18nProvider, LOCALE_STORAGE_KEY } from './I18nProvider';
import { useI18n } from './context';

function leaves(obj: unknown, prefix = ''): [string, string][] {
  if (typeof obj === 'string') return [[prefix, obj]];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k));
}

describe('dictionaries', () => {
  const enKeys = leaves(dictionaries.en)
    .map(([k]) => k)
    .sort();

  it.each(LOCALES)('%s has exactly the English key set and no empty strings', (locale) => {
    const entries = leaves(dictionaries[locale]);
    expect(entries.map(([k]) => k).sort()).toEqual(enKeys);
    for (const [key, value] of entries) expect(value.trim(), key).not.toBe('');
  });

  it.each(Object.values(V))('validation key %s exists in every language', (key) => {
    for (const locale of LOCALES) expect(lookup(dictionaries[locale], key), `${locale}:${key}`).toBeDefined();
  });

  it('Kyrgyz is genuinely translated (not English copies) for user-facing nav', () => {
    for (const key of ['nav.home', 'nav.services', 'nav.book', 'actions.cancel', 'states.errorTitle']) {
      expect(lookup(dictionaries.ky, key)).not.toBe(lookup(dictionaries.en, key));
    }
  });
});

describe('formatMessage', () => {
  it('interpolates params', () => {
    expect(formatMessage('Photo: {author} / {source}', 'en', { author: 'A', source: 'Unsplash' })).toBe('Photo: A / Unsplash');
  });

  it('selects Russian plural forms', () => {
    const msg = dictionaries.ru.common.reviewsCount;
    expect(formatMessage(msg, 'ru', { count: 1 })).toBe('1 отзыв');
    expect(formatMessage(msg, 'ru', { count: 3 })).toBe('3 отзыва');
    expect(formatMessage(msg, 'ru', { count: 25 })).toBe('25 отзывов');
  });

  it('selects English plural forms', () => {
    const msg = dictionaries.en.common.reviewsCount;
    expect(formatMessage(msg, 'en', { count: 1 })).toBe('1 review');
    expect(formatMessage(msg, 'en', { count: 2 })).toBe('2 reviews');
  });
});

describe('formatPrice', () => {
  it('uses the localized currency word', () => {
    expect(formatPrice(1500, 'ky', 'KGS', 'сом').replace(/\s/g, ' ')).toBe('1 500 сом');
    expect(formatPrice(1500, 'en', 'KGS', 'som')).toBe('1,500 som');
  });
});

function Probe() {
  const { t } = useI18n();
  return <p data-testid="probe">{t('nav.services')}</p>;
}

describe('I18nProvider + LanguageSwitcher', () => {
  it('defaults to Kyrgyz', () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('Кызматтар');
    expect(document.documentElement.lang).toBe('ky');
  });

  it('switches language, updates <html lang> and remembers the choice', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <LanguageSwitcher />
        <Probe />
      </I18nProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'RU, Русский' }));
    expect(screen.getByTestId('probe')).toHaveTextContent('Услуги');
    expect(document.documentElement.lang).toBe('ru');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ru');
    expect(screen.getByRole('button', { name: 'RU, Русский' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'EN, English' }));
    expect(screen.getByTestId('probe')).toHaveTextContent('Services');
  });

  it('restores a stored language', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('Services');
  });
});
