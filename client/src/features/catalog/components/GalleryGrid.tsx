import { useState } from 'react';
import { Expand } from 'lucide-react';
import type { GalleryItemDTO } from '@noir/shared';
import { Picture } from '@/components/media/Picture';
import { Lightbox, type LightboxItem } from '@/components/ui/Lightbox';
import { Skeleton } from '@/components/ui/Skeleton';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

/**
 * Masonry-style grid (CSS columns keep each photo's own aspect ratio). Every tile is a button that opens
 * the lightbox at that photo.
 */
export function GalleryGrid({ items, columns = 3 }: { items: GalleryItemDTO[]; columns?: 2 | 3 }) {
  const { t, l, locale } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  const lightboxItems: LightboxItem[] = items.map((item) => ({
    id: item.id,
    image: item.image,
    caption: item.caption,
    meta: item.barber ? t('gallery.byBarber', { name: item.barber.fullName }) : null,
  }));

  return (
    <>
      <ul
        className={cn(
          'gap-5 [column-fill:_balance]',
          columns === 3 ? 'columns-1 sm:columns-2 lg:columns-3' : 'columns-1 sm:columns-2',
        )}
      >
        {items.map((item, i) => (
          <li key={item.id} className="mb-5 break-inside-avoid">
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group relative block w-full overflow-hidden rounded-md border border-line-soft text-left focus-visible:outline-offset-2"
            >
              <Picture
                asset={item.image}
                decorative
                naturalRatio
                sizes={
                  columns === 3 ? '(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw' : '(min-width: 640px) 45vw, 100vw'
                }
                className="w-full"
                imgClassName="transition-transform duration-[1.4s] ease-(--ease-luxe) group-hover:scale-[1.035]"
              />
              <span
                aria-hidden
                className="absolute inset-0 flex items-end justify-between gap-3 bg-gradient-to-t from-noir-bg/85 via-noir-bg/0 to-transparent p-5 opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <span className="font-display text-xl text-ivory">{item.caption ? l(item.caption) : ''}</span>
                <Expand className="size-4 shrink-0 text-gold" />
              </span>
              <span className="sr-only">
                {t('gallery.open')}: {item.caption ? l(item.caption) : item.image.alt[locale]}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Lightbox items={lightboxItems} index={open} onIndexChange={setOpen} />
    </>
  );
}

export function GallerySkeleton({ count = 6 }: { count?: number }) {
  const { t } = useI18n();
  const ratios = ['aspect-[4/5]', 'aspect-[4/3]', 'aspect-square', 'aspect-[3/4]', 'aspect-[4/3]', 'aspect-[4/5]'];
  return (
    <div role="status" aria-label={t('a11y.loading')} className="columns-1 gap-5 sm:columns-2 lg:columns-3">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={cn('mb-5 w-full rounded-md', ratios[i % ratios.length])} />
      ))}
    </div>
  );
}
