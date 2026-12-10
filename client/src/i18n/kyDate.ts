/**
 * Kyrgyz date formatting fallback.
 * Chromium-based browsers ship ICU without Kyrgyz date data, so Intl.DateTimeFormat('ky-KG')
 * silently falls back to Russian. When that happens we compose the date ourselves using the
 * CLDR Kyrgyz names and patterns (e.g. "10-декабрь, бейшемби").
 */
const MONTHS_LONG = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];
const MONTHS_SHORT = ['янв.', 'фев.', 'мар.', 'апр.', 'май', 'июн.', 'июл.', 'авг.', 'сен.', 'окт.', 'ноя.', 'дек.'];
const WEEKDAYS_LONG = ['жекшемби', 'дүйшөмбү', 'шейшемби', 'шаршемби', 'бейшемби', 'жума', 'ишемби'];
const WEEKDAYS_SHORT = ['жек.', 'дүй.', 'шейш.', 'шарш.', 'бейш.', 'жума', 'ишм.'];

export function hasNativeKyrgyzDates(): boolean {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf(['ky']).length > 0;
  } catch {
    return false;
  }
}

/** Calendar fields of `date` in `timeZone`, independent of the browser's locale data. */
function partsIn(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const weekdayIndex = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return {
    year: Number(get('year')),
    month: Number(get('month')) - 1,
    day: Number(get('day')),
    weekday: weekdayIndex,
    hour: get('hour'),
    minute: get('minute'),
  };
}

export function formatKyrgyzDate(date: Date, options: Intl.DateTimeFormatOptions = {}, timeZone = 'Asia/Bishkek'): string {
  const p = partsIn(date, timeZone);
  const opts: Intl.DateTimeFormatOptions =
    options.weekday || options.day || options.month || options.year || options.hour || options.minute
      ? options
      : { day: 'numeric', month: 'numeric', year: 'numeric' };

  const weekday = opts.weekday ? (opts.weekday === 'long' ? WEEKDAYS_LONG : WEEKDAYS_SHORT)[p.weekday] : '';
  const time = opts.hour || opts.minute ? `${p.hour}:${p.minute}` : '';

  let datePart = '';
  if (opts.month === 'numeric' || opts.month === '2-digit') {
    // CLDR ky short pattern: dd.MM.yy / d.MM.y
    const dd = String(p.day).padStart(2, '0');
    const mm = String(p.month + 1).padStart(2, '0');
    datePart = opts.year ? `${dd}.${mm}.${p.year}` : `${dd}.${mm}`;
  } else if (opts.month) {
    const month = (opts.month === 'long' ? MONTHS_LONG : MONTHS_SHORT)[p.month];
    datePart = opts.day ? `${p.day}-${month}` : month!;
    if (opts.year) datePart = `${p.year}-ж. ${datePart}`;
  } else if (opts.day) {
    datePart = String(p.day);
  } else if (opts.year) {
    datePart = `${p.year}-ж.`;
  }

  return [[datePart, weekday].filter(Boolean).join(', '), time].filter(Boolean).join(' ');
}
