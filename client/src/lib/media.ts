import type { MediaAsset } from '@noir/shared';

// Asset types are shared with the API contracts.
export type { CloudinaryAsset, FirebaseStorageAsset, MediaAsset, MediaCredit, UnsplashAsset } from '@noir/shared';

const WIDTHS = [480, 768, 1080, 1440, 1920, 2560];

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;

export function imageUrl(asset: MediaAsset, width: number, quality = 72): string {
  if (asset.provider === 'unsplash') {
    return `https://images.unsplash.com/${asset.photoPath}?auto=format&fit=crop&w=${width}&q=${quality}`;
  }
  if (asset.provider === 'firebase') {
    // Stored originals; the server builds the URL. Width variants are not generated (no resize extension).
    return asset.url;
  }
  if (!cloudName) {
    throw new Error(`Cloudinary asset "${asset.id}" requires VITE_CLOUDINARY_CLOUD_NAME`);
  }
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,c_limit,w_${width}/${asset.publicId}`;
}

export function imageSrcSet(asset: MediaAsset, maxWidth = 2560): string {
  if (asset.provider === 'firebase') return `${asset.url} ${asset.width}w`;
  return WIDTHS.filter((w) => w <= Math.min(maxWidth, asset.width))
    .map((w) => `${imageUrl(asset, w)} ${w}w`)
    .join(', ');
}
