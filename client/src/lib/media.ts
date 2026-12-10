import type { LocalizedText } from '@noir/shared';

/**
 * Every image NOIR shows is a MediaAsset with its source and attribution.
 * - provider "unsplash": hot-linked from images.unsplash.com (as Unsplash's guidelines require), resized via imgix params.
 * - provider "cloudinary": uploaded through the admin (Phase 9); `publicId` exists only after a successful upload.
 * Nothing is marked as Cloudinary unless it really lives there.
 */
export interface MediaCredit {
  author: string;
  authorUrl: string;
  source: 'Unsplash' | 'NOIR';
  sourceUrl: string;
}

interface BaseAsset {
  id: string;
  alt: LocalizedText;
  /** Original pixel size, measured from the source. */
  width: number;
  height: number;
  /** Focal point for object-position, e.g. "50% 30%". */
  focus?: string;
  credit: MediaCredit;
}

export interface UnsplashAsset extends BaseAsset {
  provider: 'unsplash';
  /** e.g. "photo-1503951914875-452162b0f3f1" */
  photoPath: string;
}

export interface CloudinaryAsset extends BaseAsset {
  provider: 'cloudinary';
  publicId: string;
}

export type MediaAsset = UnsplashAsset | CloudinaryAsset;

const WIDTHS = [480, 768, 1080, 1440, 1920, 2560];

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;

export function imageUrl(asset: MediaAsset, width: number, quality = 72): string {
  if (asset.provider === 'unsplash') {
    return `https://images.unsplash.com/${asset.photoPath}?auto=format&fit=crop&w=${width}&q=${quality}`;
  }
  if (!cloudName) {
    throw new Error(`Cloudinary asset "${asset.id}" requires VITE_CLOUDINARY_CLOUD_NAME`);
  }
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,c_limit,w_${width}/${asset.publicId}`;
}

export function imageSrcSet(asset: MediaAsset, maxWidth = 2560): string {
  return WIDTHS.filter((w) => w <= Math.min(maxWidth, asset.width))
    .map((w) => `${imageUrl(asset, w)} ${w}w`)
    .join(', ');
}
