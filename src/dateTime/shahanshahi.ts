import { toEnglishDigits, toNativeDigits } from '../converters/stringExtensions';

export const SHAHANSHAHI_OFFSET = 1180;

export const PERSIAN_MONTH_NAMES = [
  '',
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسپند',
] as const;

export const PERSIAN_WEEKDAY_NAMES: Record<number, string> = {
  0: 'یکشنبه',
  1: 'دوشنبه',
  2: 'سه‌شنبه',
  3: 'چهارشنبه',
  4: 'پنج‌شنبه',
  5: 'جمعه',
  6: 'شنبه',
};

export const SHAHANSHAHI_WEEKDAY_NAMES: Record<number, string> = {
  6: 'کیوان شید - شنبه',
  0: 'مهر شید - یکشنبه',
  1: 'مه شید - دوشنبه',
  2: 'بهرام شید - سه‌شنبه',
  3: 'تیر شید - چهارشنبه',
  4: 'هرمز شید - پنج‌شنبه',
  5: 'ناهید شید (آدینه) - جمعه',
};

export interface JalaliDateParts {
  year: number;
  month: number;
  day: number;
}

export interface ShahanshahiDateParts extends JalaliDateParts {
  shamsiYear: number;
}

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

/**
 * Exact Gregorian to Jalali (Shamsi) conversion.
 */
export function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDateParts {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    div(gy2 + 3, 4) -
    div(gy2 + 99, 100) +
    div(gy2 + 399, 400) +
    gd +
    gdm[gm - 1];
  let jy = -1595 + 33 * div(days, 12053);
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    jy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + div(days, 31) : 7 + div(days - 186, 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { year: jy, month: jm, day: jd };
}

/**
 * Exact Jalali (Shamsi) to Gregorian conversion.
 */
export function jalaliToGregorian(jy: number, jm: number, jd: number): { year: number; month: number; day: number } {
  const jy1 = jy + 1595;
  let days =
    -355668 +
    365 * jy1 +
    div(jy1, 33) * 8 +
    div((jy1 % 33) + 3, 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * div(days, 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * div(--days, 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    gy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const isLeap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const salA = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 1; gm <= 12 && gd > salA[gm]; gm++) {
    gd -= salA[gm];
  }
  return { year: gy, month: gm, day: gd };
}

export function isJalaliLeapYear(jy: number): boolean {
  const mods = [1, 5, 9, 13, 17, 22, 26, 30];
  return mods.includes(((jy % 33) + 33) % 33);
}

export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

function getDatePartsInTimeZone(date: Date, timeZone = 'Asia/Tehran') {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    weekday: 'short',
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const hourNum = Number(map.hour) === 24 ? 0 : Number(map.hour);
  return {
    gy: Number(map.year),
    gm: Number(map.month),
    gd: Number(map.day),
    hour: hourNum,
    minute: Number(map.minute),
    second: Number(map.second),
    dayOfWeek: weekdayMap[map.weekday] ?? date.getDay(),
  };
}

export function parseDateInput(input: Date | string | number): Date {
  if (input instanceof Date) return input;
  if (typeof input === 'number') return new Date(input);
  const str = String(input).trim();
  if (!str) return new Date(NaN);

  // If the string is a SQL/ISO timestamp without an explicit timezone offset (e.g. "2026-12-04T23:13:22.1234567"
  // or "2026-12-04 23:13:22"), treat it strictly as UTC rather than browser local time.
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (dateOnlyMatch) {
    return new Date(`${str}T00:00:00.000Z`);
  }

  const naiveIsoMatch = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})(?:\.(\d+))?$/.exec(str);
  if (naiveIsoMatch) {
    const ms = naiveIsoMatch[3] ? `.${naiveIsoMatch[3].slice(0, 3).padEnd(3, '0')}` : '';
    return new Date(`${naiveIsoMatch[1]}T${naiveIsoMatch[2]}${ms}Z`);
  }

  return new Date(str);
}

export function getShahanshahiDateParts(
  dateInput: Date | string | number = new Date(),
  timeZone = 'Asia/Tehran'
): ShahanshahiDateParts & { hour: number; minute: number; second: number; dayOfWeek: number } {
  const dt = parseDateInput(dateInput);
  if (Number.isNaN(dt.getTime())) {
    throw new Error('تاریخ ورودی معتبر نیست.');
  }
  const tz = getDatePartsInTimeZone(dt, timeZone);
  const jalali = gregorianToJalali(tz.gy, tz.gm, tz.gd);
  return {
    year: jalali.year + SHAHANSHAHI_OFFSET,
    shamsiYear: jalali.year,
    month: jalali.month,
    day: jalali.day,
    hour: tz.hour,
    minute: tz.minute,
    second: tz.second,
    dayOfWeek: tz.dayOfWeek,
  };
}

export function getShahanshahiYear(dateInput: Date | string | number = new Date(), timeZone = 'Asia/Tehran'): number {
  return getShahanshahiDateParts(dateInput, timeZone).year;
}

export type ShahanshahiFormatType = 1 | 2 | 3 | 4 | 5;

export interface ShahanshahiFormatOptions {
  formatType?: ShahanshahiFormatType;
  includeTime?: boolean;
  includeSeconds?: boolean;
  persianDigits?: boolean;
  timeZone?: string;
}

/**
 * Convert a Gregorian Date to Shahanshahi string (ported from ConvertDateTime.MiladiToShamsiAndShahanshahi).
 * formatType:
 *  1 => 2585/09/09
 *  2 => 2585/آذر/09
 *  3 => 2585/09/مه شید - دوشنبه
 *  4 => 2585/آذر/مه شید - دوشنبه
 *  5 => 2585/مه شید - دوشنبه/آذر
 */
export function miladiToShahanshahi(
  dateInput: Date | string | number = new Date(),
  optionsOrFormatType: ShahanshahiFormatType | ShahanshahiFormatOptions = 1
): string {
  const opts: ShahanshahiFormatOptions =
    typeof optionsOrFormatType === 'number'
      ? { formatType: optionsOrFormatType }
      : optionsOrFormatType;

  const {
    formatType = 1,
    includeTime = false,
    includeSeconds = true,
    persianDigits = true,
    timeZone = 'Asia/Tehran',
  } = opts;

  const p = getShahanshahiDateParts(dateInput, timeZone);
  const mm = String(p.month).padStart(2, '0');
  const dd = String(p.day).padStart(2, '0');
  const monthName = PERSIAN_MONTH_NAMES[p.month] ?? '';
  const dayName = SHAHANSHAHI_WEEKDAY_NAMES[p.dayOfWeek] ?? '';

  let datePart: string;
  switch (formatType) {
    case 2:
      datePart = `${p.year}/${monthName}/${dd}`;
      break;
    case 3:
      datePart = `${p.year}/${mm}/${dayName}`;
      break;
    case 4:
      datePart = `${p.year}/${monthName}/${dayName}`;
      break;
    case 5:
      datePart = `${p.year}/${dayName}/${monthName}`;
      break;
    case 1:
    default:
      datePart = `${p.year}/${mm}/${dd}`;
      break;
  }

  if (includeTime) {
    const hh = String(p.hour).padStart(2, '0');
    const mi = String(p.minute).padStart(2, '0');
    const ss = String(p.second).padStart(2, '0');
    const timePart = includeSeconds ? `${hh}:${mi}:${ss}` : `${hh}:${mi}`;
    datePart = `${datePart} ${timePart}`;
  }

  return persianDigits ? toNativeDigits(datePart, 'fa') : datePart;
}

/**
 * Convert a Shahanshahi date string (e.g. "2585/09/09" or "۲۵۸۵/۰۹/۰۹") to a Gregorian Date.
 */
export function shahanshahiToMiladi(dateStr: string): Date {
  if (!dateStr || !dateStr.trim()) {
    throw new Error('تاریخ نمی‌تواند خالی باشد.');
  }
  const clean = toEnglishDigits(dateStr).trim();
  const parts = clean.split('/');
  if (parts.length !== 3) {
    throw new Error('لطفاً تاریخ را با فرمت yyyy/MM/dd وارد کنید (مثلاً 2585/09/09).');
  }
  const shahanshahiYear = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (!Number.isInteger(shahanshahiYear) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error('لطفاً تاریخ را با فرمت yyyy/MM/dd وارد کنید (مثلاً 2585/09/09).');
  }

  const shamsiYear = shahanshahiYear - SHAHANSHAHI_OFFSET;
  if (shamsiYear < 1 || shamsiYear > 9378 || month < 1 || month > 12) {
    throw new Error('سال یا ماه خارج از محدوده معتبر است.');
  }

  const maxDay = getJalaliMonthLength(shamsiYear, month);
  if (day < 1 || day > maxDay) {
    throw new Error(`روز باید بین 1 تا ${maxDay} باشد.`);
  }

  const g = jalaliToGregorian(shamsiYear, month, day);
  return new Date(Date.UTC(g.year, g.month - 1, g.day, 0, 0, 0));
}

export function miladiToShamsi(
  dateInput: Date | string | number = new Date(),
  timeZone = 'Asia/Tehran',
  persianDigits = false
): string {
  const p = getShahanshahiDateParts(dateInput, timeZone);
  const str = `${p.shamsiYear}/${String(p.month).padStart(2, '0')}/${String(p.day).padStart(2, '0')}`;
  return persianDigits ? toNativeDigits(str, 'fa') : str;
}

export function shamsiToMiladi(shDate: string): Date {
  const clean = toEnglishDigits(shDate).trim();
  const parts = clean.split('/');
  if (parts.length !== 3) throw new Error('فرمت تاریخ شمسی معتبر نیست.');
  const jy = Number(parts[0]);
  const jm = Number(parts[1]);
  const jd = Number(parts[2]);
  const g = jalaliToGregorian(jy, jm, jd);
  return new Date(Date.UTC(g.year, g.month - 1, g.day, 0, 0, 0));
}

const PERSIAN_OCCASIONS: Record<string, string> = {
  '1/1': 'سال نو',
  '1/12': 'روز طبیعت',
  '1/19': 'روز بزرگداشت عطار نیشابوری',
  '2/1': 'روز بزرگداشت سعدی',
  '2/10': 'روز ملی خلیج فارس',
  '2/15': 'روز بزرگداشت شیخ بهایی',
  '2/19': 'روز بزرگداشت فردوسی | روز بزرگداشت حکیم عمر خیام',
  '4/14': 'روز قلم',
  '5/14': 'صدور فرمان مشروطیت',
  '6/1': 'روز پزشک',
  '6/27': 'روز شعر و ادب فارسی',
  '7/8': 'روز بزرگداشت مولوی',
  '7/20': 'روز بزرگداشت حافظ',
  '8/24': 'روز کتاب و کتابخوانی',
  '9/25': 'روز پژوهش',
  '12/5': 'روز بزرگداشت خواجه نصیرالدین طوسی - روز مهندس',
  '12/15': 'روز درختکاری',
  '12/29': 'روز ملی شدن صنعت نفت ایران',
};

export function getPersianOccasion(dateInput: Date | string | number = new Date(), timeZone = 'Asia/Tehran'): string {
  const p = getShahanshahiDateParts(dateInput, timeZone);
  return PERSIAN_OCCASIONS[`${p.month}/${p.day}`] ?? '';
}
