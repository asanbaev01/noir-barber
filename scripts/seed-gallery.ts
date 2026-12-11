import type { MediaInput } from '@noir/shared/schemas';

/**
 * Demo gallery: six photos chosen one by one on Unsplash (2026-12-11), each checked to be under the
 * Unsplash License (https://unsplash.com/license, free, not Unsplash+). Not used elsewhere on the site.
 */
type Item = { image: MediaInput; caption: { ky: string; ru: string; en: string } | null };

export const photo = (
  id: string,
  photoPath: string,
  width: number,
  height: number,
  author: string,
  username: string,
  page: string,
  alt: { ky: string; ru: string; en: string },
): MediaInput => ({
  provider: 'unsplash',
  id,
  photoPath,
  width,
  height,
  alt,
  credit: {
    author,
    authorUrl: `https://unsplash.com/@${username}`,
    source: 'Unsplash',
    sourceUrl: `https://unsplash.com/photos/${page}`,
  },
});

export const DEMO_GALLERY: Item[] = [
  {
    image: photo(
      'gallery-thinning-shears',
      'photo-1657105052497-f996284ffff8',
      4480,
      6720,
      'Gulom Nazarov',
      'modelyano',
      'barber-trimming-hair-with-thinning-shears-DrG4V5skbMY',
      {
        ky: 'Барбер тарак жана жукартуучу кайчы менен чачты кырктап жатат',
        ru: 'Барбер подстригает волосы филировочными ножницами и расчёской',
        en: 'A barber trimming hair with thinning shears and a comb',
      },
    ),
    caption: { ky: 'Текстура', ru: 'Текстура', en: 'Texture' },
  },
  {
    image: photo(
      'gallery-beard-scissors',
      'photo-1599011176306-4a96f1516d4d',
      4000,
      6000,
      'Mr Shave',
      'mrshave',
      'barber-trimming-beard-in-salon-4k60yfGy7fU',
      {
        ky: 'Барбер сакалды кайчы менен тегиздеп жатат',
        ru: 'Барбер подравнивает бороду ножницами',
        en: 'A barber shaping a beard with scissors',
      },
    ),
    caption: { ky: 'Сакал контуру', ru: 'Контур бороды', en: 'Beard outline' },
  },
  {
    image: photo(
      'gallery-clipper-fade',
      'photo-1640301133543-41fe25ad6450',
      3736,
      4670,
      'Mitchell Orr',
      'mitchorr',
      'a-man-getting-his-hair-cut-by-a-barber-xO8OpsasyZA',
      {
        ky: 'Барбер машинка менен кыска фейд жасап жатат',
        ru: 'Барбер делает короткий фейд машинкой',
        en: 'A barber cutting a short fade with clippers',
      },
    ),
    caption: { ky: 'Кыска фейд', ru: 'Короткий фейд', en: 'Short fade' },
  },
  {
    image: photo(
      'gallery-clipper-closeup',
      'photo-1635273051839-003bf06a8751',
      3853,
      5780,
      'Salah Regouane',
      'salaheregouane',
      'a-close-up-of-a-person-cutting-another-persons-hair-MRCdF3qUbp0',
      {
        ky: 'Машинка менен кырктоонун жакын көрүнүшү',
        ru: 'Крупный план стрижки машинкой',
        en: 'Close-up of a clipper cut',
      },
    ),
    caption: null,
  },
  {
    image: photo(
      'gallery-curls',
      'photo-1567894340315-735d7c361db0',
      3044,
      4048,
      'Obi',
      'obionyeador',
      'man-cutting-hair-man--sRVfY0f2d8',
      {
        ky: 'Барбер тармал чачка форма берип жатат',
        ru: 'Барбер придаёт форму кудрявым волосам',
        en: 'A barber shaping curly hair',
      },
    ),
    caption: { ky: 'Тармал чач', ru: 'Кудрявые волосы', en: 'Curls' },
  },
  {
    image: photo(
      'gallery-detail-work',
      'photo-1735150949874-ec9c9c82b2c4',
      4000,
      5000,
      'Victor Sirbu',
      'victorsirbu04',
      'a-man-getting-his-hair-cut-at-a-barber-shop-a04Xt_QI8c8',
      {
        ky: 'Барбершопто кардар чач кырктатып жатат',
        ru: 'Клиент стрижётся в барбершопе',
        en: 'A client getting a haircut in a barbershop',
      },
    ),
    caption: null,
  },
];
