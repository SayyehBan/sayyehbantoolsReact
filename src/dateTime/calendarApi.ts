import { normalizeLanguageCode } from '../languages/validateLanguage';
import { getPersianOccasion, miladiToShahanshahi, parseDateInput } from './shahanshahi';

export type CalendarOccasionScope = 0 | 1 | 2 | 3;
export type CalendarHolidayType = 0 | 1 | 2 | 3;
export type CalendarOccasionMood = 0 | 1 | 2 | 3;

export interface CalendarOccasionItem {
  occasionId: number;
  countryNameId: number;
  monthId: number;
  day: number;
  nationalOccasion: string | null;
  globalOccasion: string | null;
  occasionDetails: string | null;
  isCeremonialHoliday: boolean;
  occasionScope: CalendarOccasionScope;
  occasionScopeTitle: string;
  holidayType: CalendarHolidayType;
  holidayTypeTitle: string;
  occasionMood?: CalendarOccasionMood;
  occasionMoodTitle?: string;
  languageCode: string;
  sourceLanguageCode: string;
  isTranslated: boolean;
}

export interface CalendarDayInfo {
  languageCode: string;
  countryNameId: number;
  calendarType: string;
  timeZoneId: string;
  utcNow: string;
  countryLocalDateTime: string;
  gregorianDate: string;
  gregorianYear: number;
  gregorianMonth: number;
  gregorianDay: number;
  calendarYear: number;
  calendarMonth: number;
  calendarDay: number;
  formattedDate: string;
  formattedDateNativeDigits: string;
  shahanshahiDate: string;
  shahanshahiYear: number;
  weekRow: number;
  weekName: string;
  weekMeaning: string | null;
  monthRow: number;
  monthName: string;
  monthMeaning: string | null;
  dayOffWeekRow: number;
  isWeeklyHoliday: boolean;
  isCeremonialHoliday: boolean;
  isHoliday: boolean;
  holidayType: CalendarHolidayType;
  holidayTypeTitle: string;
  occasionScope: CalendarOccasionScope;
  occasionScopeTitle: string;
  occasionMood?: CalendarOccasionMood;
  occasionMoodTitle?: string;
  hasCelebration?: boolean;
  hasMourning?: boolean;
  nationalOccasionSummary: string | null;
  globalOccasionSummary: string | null;
  bannerText: string;
  bannerTextNativeDigits: string;
  occasions: CalendarOccasionItem[];
}

export interface CalendarDayBannerData {
  languageCode: string;
  countryNameId: number;
  calendarType: string;
  formattedDate: string;
  formattedDateNativeDigits: string;
  nationalOccasion: string | null;
  globalOccasion: string | null;
  isWeeklyHoliday: boolean;
  isCeremonialHoliday: boolean;
  isHoliday: boolean;
  holidayTypeTitle: string;
  occasionScopeTitle: string;
  occasionMood?: CalendarOccasionMood;
  occasionMoodTitle?: string;
  hasCelebration?: boolean;
  hasMourning?: boolean;
  bannerText: string;
  bannerTextNativeDigits: string;
  utcTimestamp: string;
  occasions?: CalendarOccasionItem[];
}

export interface CalendarMonthView {
  languageCode: string;
  countryNameId: number;
  calendarType: string;
  year: number;
  month: number;
  monthName: string;
  monthMeaning: string | null;
  daysInMonth: number;
  firstDayWeekRow: number;
  days: CalendarDayInfo[];
}

export interface CalendarApiRequestOptions {
  countryNameId?: number;
  utcDate?: Date | string;
  nativeDigits?: boolean;
  includeHolidayTag?: boolean;
  refreshIntervalMs?: number;
  enableRealtime?: boolean;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}

function buildUrl(
  apiUrl: string,
  endpointPath: string,
  params: Record<string, string | number | undefined>
): string {
  if (!apiUrl || !apiUrl.trim()) {
    throw new Error('آدرس سرویس API تقویم نمی‌تواند خالی باشد.');
  }
  const base = apiUrl.trim().replace(/\/+$/, '');
  const path = endpointPath.replace(/^\/+/, '');
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      query.set(k, String(v));
    }
  }
  const qs = query.toString();
  return qs ? `${base}/${path}?${qs}` : `${base}/${path}`;
}

function toUtcIso(utcDate?: Date | string): string | undefined {
  if (!utcDate) return undefined;
  const dt = parseDateInput(utcDate);
  return Number.isNaN(dt.getTime()) ? undefined : dt.toISOString();
}

export function formatCalendarBannerText(
  banner: CalendarDayBannerData,
  nativeDigits = false,
  includeHolidayTag = true
): string {
  const baseText = nativeDigits ? banner.bannerTextNativeDigits : banner.bannerText;
  if (!includeHolidayTag || !banner.isHoliday || !banner.holidayTypeTitle) {
    return baseText;
  }
  return `${baseText} (${banner.holidayTypeTitle})`;
}

/**
 * دریافت اطلاعات کامل بنر روز از سرویس API_Calendar
 */
export async function fetchCalendarDayBannerInfo(
  apiUrl: string,
  languageCode = 'fa',
  options: CalendarApiRequestOptions = {}
): Promise<CalendarDayBannerData | null> {
  const lang = normalizeLanguageCode(languageCode, 'fa');
  const fetchFn = options.fetcher ?? globalThis.fetch;
  if (!fetchFn) {
    throw new Error('Fetch API در این محیط در دسترس نیست.');
  }

  const url = buildUrl(apiUrl, 'api/Calendar/GetDayBanner', {
    languageCode: lang,
    countryNameId: options.countryNameId,
    utcDate: toUtcIso(options.utcDate),
  });

  const response = await fetchFn(url, {
    method: 'GET',
    signal: options.signal,
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    return null;
  }
  return (await response.json()) as CalendarDayBannerData;
}

/**
 * دستور ساده یک‌خطی برای گرفتن متن تقویم روز با مناسبت به زبان دلخواه از API_Calendar
 * مثال خروجی: "تاریخ 2585/09/25 روز پژوهش و فناوری"
 */
export async function fetchCalendarDayBanner(
  apiUrl: string,
  languageCode = 'fa',
  options: CalendarApiRequestOptions = {}
): Promise<string> {
  const lang = normalizeLanguageCode(languageCode, 'fa');
  try {
    const banner = await fetchCalendarDayBannerInfo(apiUrl, lang, options);
    if (banner) {
      return formatCalendarBannerText(
        banner,
        options.nativeDigits ?? false,
        options.includeHolidayTag ?? true
      );
    }
  } catch {
    // fallback offline only when requested or API unreachable
  }

  if (lang === 'fa') {
    const dt = options.utcDate ? parseDateInput(options.utcDate) : new Date();
    const shDate = miladiToShahanshahi(dt, {
      formatType: 1,
      persianDigits: options.nativeDigits ?? false,
    });
    const occ = getPersianOccasion(dt);
    return occ ? `تاریخ ${shDate} ${occ}` : `تاریخ ${shDate}`;
  }

  return '';
}

/**
 * دریافت اطلاعات کامل روز (مشابه time.ir) از سرویس API_Calendar
 */
export async function fetchCalendarDayInfo(
  apiUrl: string,
  languageCode = 'fa',
  options: CalendarApiRequestOptions = {}
): Promise<CalendarDayInfo | null> {
  const lang = normalizeLanguageCode(languageCode, 'fa');
  const fetchFn = options.fetcher ?? globalThis.fetch;
  if (!fetchFn) {
    throw new Error('Fetch API در این محیط در دسترس نیست.');
  }

  const url = buildUrl(apiUrl, 'api/Calendar/GetToday', {
    languageCode: lang,
    countryNameId: options.countryNameId,
    utcDate: toUtcIso(options.utcDate),
  });

  const response = await fetchFn(url, {
    method: 'GET',
    signal: options.signal,
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) return null;
  return (await response.json()) as CalendarDayInfo;
}

/**
 * دریافت نمای کامل جدول ماهانه از سرویس API_Calendar
 */
export async function fetchCalendarMonth(
  apiUrl: string,
  options: {
    year?: number;
    month?: number;
    languageCode?: string;
    countryNameId?: number;
    signal?: AbortSignal;
    fetcher?: typeof fetch;
  } = {}
): Promise<CalendarMonthView | null> {
  const lang = normalizeLanguageCode(options.languageCode ?? 'fa', 'fa');
  const fetchFn = options.fetcher ?? globalThis.fetch;
  if (!fetchFn) {
    throw new Error('Fetch API در این محیط در دسترس نیست.');
  }

  const url = buildUrl(apiUrl, 'api/Calendar/GetMonthCalendar', {
    languageCode: lang,
    year: options.year,
    month: options.month,
    countryNameId: options.countryNameId,
  });

  const response = await fetchFn(url, {
    method: 'GET',
    signal: options.signal,
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) return null;
  return (await response.json()) as CalendarMonthView;
}
