import type { UnsplashAsset } from '@/lib/media';

/**
 * Curated photography, one entry per use. Each photo was reviewed individually and confirmed as free
 * under the Unsplash License (not Unsplash+). Sizes were measured from the originals.
 * Each photo appears in exactly one place. Service, barber and gallery photos are business content: they
 * come from the database (Phase 4) in the same MediaAsset shape, never from this file.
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
  aboutInterior: {
    id: 'about-interior',
    provider: 'unsplash',
    photoPath: 'photo-1773904215697-e6c21fc27ac2',
    width: 2433,
    height: 3637,
    focus: '50% 60%',
    alt: {
      ky: 'Күңүрт жарыктагы барбер залындагы кооз креслолор жана раковиналар',
      ru: 'Роскошные барберские кресла и раковины в приглушённом свете',
      en: 'Luxurious barber chairs and basins in a dimly lit salon',
    },
    credit: {
      author: '@tanyabarrow',
      authorUrl: 'https://unsplash.com/@tanyabarrow',
      source: 'Unsplash',
      sourceUrl: 'https://unsplash.com/photos/luxurious-barber-chairs-and-sinks-in-a-dimly-lit-salon-fa0DqQ91dWU',
    },
  },
  aboutTools: {
    id: 'about-tools',
    provider: 'unsplash',
    photoPath: 'photo-1621605815319-7b2ecd0b78cf',
    width: 5760,
    height: 3840,
    focus: '45% 55%',
    alt: {
      ky: 'Таш тактадагы барбердин аспаптары: машинка, кайчылар жана тарак',
      ru: 'Инструменты барбера на сланцевой доске: машинка, ножницы и расчёска',
      en: 'Barber tools laid out on slate: clippers, scissors and a comb',
    },
    credit: {
      author: 'Andrea Donato',
      authorUrl: 'https://unsplash.com/@andreadonato',
      source: 'Unsplash',
      sourceUrl: 'https://unsplash.com/photos/black-and-silver-scissors-and-black-framed-eyeglasses-on-black-textile-oVQvuLDrgOU',
    },
  },
  contact: {
    id: 'contact-salon',
    provider: 'unsplash',
    photoPath: 'photo-1792523227995-9ac04cf1d94d',
    width: 6000,
    height: 4000,
    focus: '50% 55%',
    alt: {
      ky: 'Кара дубалдуу залдагы эки кара-алтын барбер креслосу',
      ru: 'Два чёрно-золотых барберских кресла в зале с тёмными стенами',
      en: 'Two black and gold barber chairs in a room with dark walls',
    },
    credit: {
      author: 'Mustafa Sheikhmouss',
      authorUrl: 'https://unsplash.com/@xalo_mustafa',
      source: 'Unsplash',
      sourceUrl: 'https://unsplash.com/photos/barber-chairs-in-modern-salon-k79pEH5HB84',
    },
  },
  auth: {
    id: 'auth-razor',
    provider: 'unsplash',
    photoPath: 'photo-1599351431202-1e0f0137899a',
    width: 4016,
    height: 6016,
    focus: '50% 40%',
    alt: {
      ky: 'Барбер устара менен кардардын чачын тегиздеп жатат',
      ru: 'Барбер подравнивает волосы клиента опасной бритвой',
      en: 'A barber shaping a client’s hairline with a straight razor',
    },
    credit: {
      author: 'Agustin Fernandez',
      authorUrl: 'https://unsplash.com/@agustinfernandez',
      source: 'Unsplash',
      sourceUrl: 'https://unsplash.com/photos/barber-trimming-hair-with-straight-razor-1Pmp9uxK8X8',
    },
  },
} satisfies Record<string, UnsplashAsset>;
