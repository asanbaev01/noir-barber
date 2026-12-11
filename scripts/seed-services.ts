import type { MediaInput } from '@noir/shared/schemas';
import { photo } from './seed-gallery';

/**
 * Demo service photos: one per service it illustrates, chosen on Unsplash (2026-12-11) for a dark, warm
 * barbershop look and checked to be under the Unsplash License (https://unsplash.com/license, free, not
 * Unsplash+). None of them is reused in the gallery or the barber portraits; credits are shown on the site.
 * Services without an entry keep image: null and show the NOIR monogram.
 */
export const DEMO_SERVICE_IMAGES: Record<string, MediaInput> = {
  'signature-cut': {
    ...photo(
      'service-signature-cut',
      'photo-1647140655214-e4a2d914971f',
      4141,
      5176,
      'Nate Johnston',
      'natejohnston',
      'a-man-cutting-another-mans-hair-with-a-pair-of-scissors-tgPrIYnW3g4',
      {
        ky: 'Барбер кардардын чачын кайчы жана тарак менен кырктап жатат',
        ru: 'Барбер стрижёт клиента ножницами и расчёской',
        en: 'A barber cutting a client’s hair with scissors and a comb',
      },
    ),
    focus: '50% 35%',
  },
  'beard-sculpt': {
    ...photo(
      'service-beard-sculpt',
      'photo-1705976062088-5433328c2dcd',
      5472,
      3648,
      'César Badilla Miranda',
      'xbmpro',
      'a-man-getting-his-hair-cut-at-a-barber-shop-t34TLxxmwws',
      {
        ky: 'Барбер кардардын сакалын машинка менен калыпка салып жатат',
        ru: 'Барбер оформляет бороду клиента машинкой',
        en: 'A barber shaping a client’s beard with clippers',
      },
    ),
    focus: '70% 40%',
  },
  'royal-shave': {
    ...photo(
      'service-royal-shave',
      'photo-1596728325488-58c87691e9af',
      6016,
      4000,
      'Antonio Reynoso',
      'infantleon',
      'man-in-black-shirt-holding-smartphone-_25iXtaa6oY',
      {
        ky: 'Барбершопто устара менен классикалык кыруу',
        ru: 'Классическое бритьё опасной бритвой в барбершопе',
        en: 'A classic straight-razor shave in a barbershop',
      },
    ),
    focus: '45% 45%',
  },
  'cut-and-beard': {
    ...photo(
      'service-cut-and-beard',
      'photo-1618049049816-43a00d5b0c3d',
      3824,
      5837,
      'Damian Barczak',
      'barczakshoots',
      'man-in-white-collared-shirt-5st86wYikQQ',
      {
        ky: 'Жаңы кырктырылган чачы жана калыпка салынган сакалы бар эркек',
        ru: 'Мужчина со свежей стрижкой и оформленной бородой',
        en: 'A man with a fresh haircut and a shaped beard',
      },
    ),
    focus: '50% 35%',
  },
};
