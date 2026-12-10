import { LOCALES, LOCALE_META } from '@noir/shared';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

interface Props {
  variant?: 'compact' | 'full';
  className?: string;
}

/**
 * Always-visible language switch (KG · RU · EN). Each option carries its own `lang`
 * so screen readers pronounce the native name correctly.
 */
export function LanguageSwitcher({ variant = 'compact', className }: Props) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t('language.change')}
      className={cn('flex items-center', variant === 'full' ? 'gap-2' : 'gap-0.5', className)}
    >
      {LOCALES.map((code) => {
        const meta = LOCALE_META[code];
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            onClick={() => setLocale(code)}
            className={cn(
              'relative transition-colors duration-300',
              variant === 'compact'
                ? 'h-8 px-2 text-[0.66rem] font-semibold tracking-[0.2em]'
                : 'flex h-11 min-w-0 flex-1 items-center justify-center rounded-xs border px-3 text-[0.82rem] whitespace-nowrap',
              variant === 'compact' && (active ? 'text-gold-light' : 'text-muted hover:text-ivory'),
              variant === 'full' &&
                (active
                  ? 'border-gold bg-gold/10 text-gold-light'
                  : 'border-line-soft text-ivory/75 hover:border-line hover:text-ivory'),
            )}
          >
            {variant === 'compact' ? (
              <>
                {/* Visible label stays part of the accessible name (WCAG 2.5.3): "KG, Кыргызча". */}
                {meta.short}
                <span className="sr-only">, {meta.nativeName}</span>
              </>
            ) : (
              meta.nativeName
            )}
            {variant === 'compact' && active && <span aria-hidden className="absolute inset-x-2 bottom-1 h-px bg-gold" />}
          </button>
        );
      })}
    </div>
  );
}
