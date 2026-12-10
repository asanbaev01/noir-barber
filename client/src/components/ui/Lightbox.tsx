import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { LocalizedText, MediaAsset } from '@noir/shared';
import { ImageCredit } from '@/components/media/Picture';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { imageSrcSet, imageUrl } from '@/lib/media';
import { useModalDialog } from './Dialog';
import { IconButton } from './IconButton';

export interface LightboxItem {
  id: string;
  image: MediaAsset;
  caption?: LocalizedText | null;
  /** Secondary line, e.g. the barber's name. */
  meta?: string | null;
}

interface LightboxProps {
  items: LightboxItem[];
  /** Index of the open item, or null when closed. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
}

/**
 * Full-screen image viewer on a native modal <dialog>: arrow keys / Home / End, swipe on touch,
 * Escape and backdrop to close, focus returns to the thumbnail. Every image keeps its credit.
 */
export function Lightbox({ items, index, onIndexChange }: LightboxProps) {
  const { t, l, locale } = useI18n();
  const titleId = useId();
  const open = index !== null && items[index] !== undefined;
  const props = useModalDialog(open, () => onIndexChange(null));
  const swipeStart = useRef<number | null>(null);
  const count = items.length;
  const item = open ? items[index] : undefined;

  const go = (delta: number) => {
    if (index === null || count === 0) return;
    onIndexChange((index + delta + count) % count);
  };

  // Preload neighbours so arrows feel instant.
  useEffect(() => {
    if (index === null || count < 2) return;
    for (const d of [1, -1]) {
      const next = items[(index + d + count) % count];
      if (next) new Image().src = imageUrl(next.image, 1440);
    }
  }, [index, count, items]);

  const onKeyDown = (e: KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      ArrowRight: () => go(1),
      ArrowLeft: () => go(-1),
      Home: () => onIndexChange(0),
      End: () => onIndexChange(count - 1),
    };
    const action = actions[e.key];
    if (action) {
      e.preventDefault();
      action();
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') swipeStart.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1);
  };

  return (
    <dialog
      {...props}
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      className={cn(
        'm-0 h-dvh max-h-none w-screen max-w-none bg-noir-bg/95 p-0 text-ivory backdrop:bg-transparent',
        'opacity-0 transition-[opacity,overlay,display] transition-discrete duration-400 open:opacity-100 starting:open:opacity-0',
      )}
    >
      {item && (
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between gap-4 px-4 py-4 md:px-8">
            <p className="text-[0.72rem] font-semibold tracking-[0.24em] text-muted uppercase tabular" aria-live="polite">
              {t('lightbox.position', { current: index! + 1, total: count })}
            </p>
            <IconButton label={t('a11y.close')} icon={<X />} onClick={() => onIndexChange(null)} data-autofocus />
          </header>

          <div
            className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center px-4 md:px-24"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (swipeStart.current = null)}
          >
            <img
              key={item.id}
              src={imageUrl(item.image, 1440)}
              srcSet={imageSrcSet(item.image)}
              sizes="(min-width: 768px) 80vw, 100vw"
              alt={item.image.alt[locale]}
              className="max-h-full max-w-full animate-fade-in motion-reduce:animate-none rounded-xs object-contain select-none"
              draggable={false}
            />
            {count > 1 && (
              <>
                <IconButton
                  label={t('a11y.previous')}
                  icon={<ChevronLeft />}
                  onClick={() => go(-1)}
                  className="absolute left-3 hidden border border-line bg-noir-bg/70 md:inline-flex"
                />
                <IconButton
                  label={t('a11y.next')}
                  icon={<ChevronRight />}
                  onClick={() => go(1)}
                  className="absolute right-3 hidden border border-line bg-noir-bg/70 md:inline-flex"
                />
              </>
            )}
          </div>

          <footer className="flex flex-col gap-3 px-4 pt-4 pb-6 md:flex-row md:items-end md:justify-between md:px-8">
            <div className="flex flex-col gap-1">
              <h2 id={titleId} className="font-display text-[1.4rem] text-ivory">
                {item.caption ? l(item.caption) : item.image.alt[locale]}
              </h2>
              {item.meta && <p className="text-[0.85rem] text-muted">{item.meta}</p>}
            </div>
            <div className="flex items-center justify-between gap-4">
              {count > 1 && (
                <div className="flex gap-2 md:hidden">
                  <IconButton
                    label={t('a11y.previous')}
                    icon={<ChevronLeft />}
                    size="sm"
                    onClick={() => go(-1)}
                    className="border border-line"
                  />
                  <IconButton
                    label={t('a11y.next')}
                    icon={<ChevronRight />}
                    size="sm"
                    onClick={() => go(1)}
                    className="border border-line"
                  />
                </div>
              )}
              <ImageCredit asset={item.image} />
            </div>
          </footer>
        </div>
      )}
    </dialog>
  );
}
