import type { UnsplashAsset } from '@/lib/media';

/**
 * Curated photography, one entry per use. Each photo was reviewed individually and confirmed as free
 * under the Unsplash License (not Unsplash+). Sizes were measured from the originals.
 * Service, barber and gallery photos are curated in Phase 3; from Phase 4 they live in the database
 * with this same shape.
 */
export const media = {
  heroShave: {
    id: 'hero-shave',
    provider: 'unsplash',
    photoPath: 'photo-1503951914875-452162b0f3f1',
    width: 4858,
    height: 3239,
    focus: '60% 40%',
    alt: {
      ky: 'Барбер креслосунда отурган кардар, караңгы залда',
      ru: 'Клиент в барберском кресле в тёмном зале',
      en: 'A client in a barber chair in a dark, quiet room',
    },
    credit: {
      author: 'Allef Vinicius',
      authorUrl: 'https://unsplash.com/@seteph',
      source: 'Unsplash',
      sourceUrl: 'https://unsplash.com/photos/man-sitting-on-barbers-chair-IvQeAVeJULw',
    },
  },
  chairDetail: {
    id: 'chair-detail',
    provider: 'unsplash',
    photoPath: 'photo-1621645582931-d1d3e6564943',
    width: 5304,
    height: 6630,
    focus: '50% 50%',
    alt: {
      ky: 'Кара-күмүш түстөгү барбер креслосу',
      ru: 'Чёрно-серебряное барберское кресло',
      en: 'A black and silver barber chair',
    },
    credit: {
      author: 'Joshua Lawrence',
      authorUrl: 'https://unsplash.com/@orangetiephotography',
      source: 'Unsplash',
      sourceUrl: 'https://unsplash.com/photos/black-and-silver-barber-chair-dU6eE_j2My8',
    },
  },
  beardScissors: {
    id: 'beard-scissors',
    provider: 'unsplash',
    photoPath: 'photo-1517832606299-7ae9b720a186',
    width: 2848,
    height: 4288,
    focus: '45% 45%',
    alt: {
      ky: 'Устат кайчы менен сакалды тегиздеп жатат, ак-кара сүрөт',
      ru: 'Мастер подравнивает бороду ножницами, чёрно-белое фото',
      en: 'A barber trimming a beard with scissors, black and white',
    },
    credit: {
      author: 'Nathon Oski',
      authorUrl: 'https://unsplash.com/@onatecan',
      source: 'Unsplash',
      sourceUrl: 'https://unsplash.com/photos/grayscale-photography-of-person-holding-scissor-clipping-mans-beard-fE42nRlBcG8',
    },
  },
} satisfies Record<string, UnsplashAsset>;
