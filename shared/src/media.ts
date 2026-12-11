import type { LocalizedText } from './locales';

/**
 * Every image NOIR shows is a MediaAsset with its source and attribution.
 * - provider "unsplash": hot-linked from images.unsplash.com (as Unsplash's guidelines require).
 * - provider "cloudinary": kept for compatibility; not used since the move to Firebase (Phase 4).
 * - provider "firebase": stored in Firebase Storage under public/…; `url` is always computed by the server.
 * Nothing is marked as hosted somewhere unless it really lives there.
 * The same shape is returned by the API (Phase 4) and used by curated brand photography on the client.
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

export interface FirebaseStorageAsset extends BaseAsset {
  provider: 'firebase';
  /** Object path in the default bucket, always under "public/". */
  path: string;
  /** Download URL built by the server from the bucket and path (never taken from the client). */
  url: string;
}

export type MediaAsset = UnsplashAsset | CloudinaryAsset | FirebaseStorageAsset;
