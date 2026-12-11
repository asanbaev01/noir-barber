import { useState, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { imageSrcSet, imageUrl, type MediaAsset } from '@/lib/media';

interface PictureProps {
  asset: MediaAsset;
  /** Responsive `sizes` attribute, e.g. "(min-width: 1024px) 50vw, 100vw". */
  sizes: string;
  className?: string;
  imgClassName?: string;
  /** Above-the-fold images: eager load + high fetch priority. */
  priority?: boolean;
  /** Decorative usage: empty alt so screen readers skip it. */
  decorative?: boolean;
  /** Size the box to the photo's own aspect ratio (masonry grids). */
  naturalRatio?: boolean;
  /** Shown in place of the photo if it fails to load (e.g. the source is offline). */
  fallback?: ReactNode;
}

/** Responsive, localized-alt image with a skeleton until it decodes and a soft fade-in. */
export function Picture({ asset, sizes, className, imgClassName, priority, decorative, naturalRatio, fallback }: PictureProps) {
  const { locale } = useI18n();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn('relative overflow-hidden bg-noir-surface', className)}
      style={naturalRatio ? { aspectRatio: `${asset.width} / ${asset.height}` } : undefined}
    >
      {!loaded && !failed && <div aria-hidden className="skeleton absolute inset-0" />}
      {failed && fallback}
      {!failed && (
        <img
          src={imageUrl(asset, 1440)}
          srcSet={imageSrcSet(asset)}
          sizes={sizes}
          width={asset.width}
          height={asset.height}
          alt={decorative ? '' : asset.alt[locale]}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ objectPosition: asset.focus }}
          className={cn(
            'size-full object-cover transition-[opacity,scale] duration-[1400ms] ease-(--ease-luxe)',
            loaded ? 'scale-100 opacity-100' : 'scale-[1.03] opacity-0',
            imgClassName,
          )}
        />
      )}
    </div>
  );
}

/** Attribution line, required for every third-party photo. */
export function ImageCredit({ asset, className }: { asset: MediaAsset; className?: string }) {
  const { t } = useI18n();
  const { author, authorUrl, source, sourceUrl } = asset.credit;
  return (
    <p className={cn('text-[0.68rem] tracking-wide text-muted', className)}>
      {t('media.credit')
        .split(/(\{author\}|\{source\})/)
        .map((part, i) =>
          part === '{author}' ? (
            <a key={i} href={authorUrl} target="_blank" rel="noopener noreferrer" className="link-underline hover:text-ivory">
              {author}
            </a>
          ) : part === '{source}' ? (
            <a key={i} href={sourceUrl} target="_blank" rel="noopener noreferrer" className="link-underline hover:text-ivory">
              {source}
            </a>
          ) : (
            <span key={i}>{part}</span>
          ),
        )}
    </p>
  );
}
