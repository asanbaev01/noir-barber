import type { MediaInput } from '@noir/shared/schemas';
import { photo } from './seed-gallery';

/**
 * Demo barber portraits: five different people, each chosen on Unsplash (2026-12-11) for a dark studio
 * background and soft light, and checked to be under the Unsplash License (https://unsplash.com/license,
 * free, not Unsplash+). They illustrate fictional demo barbers only; the credit is shown on the profile page.
 */
export const DEMO_PORTRAITS: Record<string, MediaInput> = {
  aibek: {
    ...photo(
      'barber-aibek',
      'photo-1754473397061-e18dc1091855',
      3255,
      5785,
      'mehdi pezhvak',
      'mehdipezhvak',
      'a-man-with-a-beard-poses-for-a-portrait-43AUR3OGt3I',
      {
        ky: 'Караңгы фондо сакалчан эркектин студиялык портрети',
        ru: 'Студийный портрет бородатого мужчины на тёмном фоне',
        en: 'Studio portrait of a bearded man against a dark background',
      },
    ),
    focus: '50% 22%',
  },
  timur: {
    ...photo(
      'barber-timur',
      'photo-1795031461849-63a6d453f878',
      4016,
      6016,
      'Andrey Soldatov',
      'andrilliardbond',
      'man-with-stubble-in-black-portrait-8EtLL6UnjYQ',
      {
        ky: 'Кыска чачтуу эркектин ак-кара портрети',
        ru: 'Чёрно-белый портрет мужчины с короткой стрижкой',
        en: 'Black-and-white portrait of a man with a short haircut',
      },
    ),
    focus: '50% 25%',
  },
  nurlan: {
    ...photo(
      'barber-nurlan',
      'photo-1614010966237-74489a16848b',
      2309,
      3464,
      'Hanif Castle',
      'neefcastle',
      'man-in-black-button-up-shirt-JVH7q7lxyjY',
      {
        ky: 'Кара көйнөкчөн сакалчан эркектин портрети',
        ru: 'Портрет бородатого мужчины в чёрной рубашке',
        en: 'Portrait of a bearded man in a black shirt',
      },
    ),
    focus: '50% 25%',
  },
  daniyar: {
    ...photo(
      'barber-daniyar',
      'photo-1760004941335-6feccb7f800a',
      5295,
      8000,
      'Pixelora Art',
      'pixeloraart123',
      'man-with-glasses-looking-forward-in-the-dark-syLycODFIV4',
      {
        ky: 'Тармал чачтуу, көз айнекчен эркектин караңгы фондогу портрети',
        ru: 'Портрет мужчины с кудрявыми волосами и в очках на тёмном фоне',
        en: 'Portrait of a man with curly hair and glasses against a dark background',
      },
    ),
    focus: '50% 25%',
  },
  ermek: {
    ...photo(
      'barber-ermek',
      'photo-1764545973653-94c40d993495',
      5234,
      7851,
      'khaled elshamy',
      'khaled_elshamy20',
      'a-smiling-man-with-arms-crossed-against-black-background-_Ty7VRTlzE8',
      {
        ky: 'Кара фондо колун кайчылаштырып жылмайган эркек',
        ru: 'Улыбающийся мужчина со скрещёнными руками на чёрном фоне',
        en: 'A smiling man with arms crossed against a black background',
      },
    ),
    focus: '50% 20%',
  },
};
