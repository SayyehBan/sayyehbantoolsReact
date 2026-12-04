import { findLanguage } from '../languages/supportedLanguages';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { toNativeDigits } from '../converters/stringExtensions';
import {
  getShahanshahiDateParts,
  miladiToShahanshahi,
  parseDateInput,
  ShahanshahiFormatType,
} from './shahanshahi';

export interface LocalizedDateTimeOptions {
  /** Include date part (default: true) */
  includeDate?: boolean;
  /** Include time part (default: true) */
  includeTime?: boolean;
  /** Include seconds in time (default: true) */
  includeSeconds?: boolean;
  /** Shahanshahi display format (1..5) when language is Persian (default: 1) */
  shahanshahiFormat?: ShahanshahiFormatType;
  /** Use native digits for Persian and scripts with native numerals (default: true) */
  nativeDigits?: boolean;
  /**
   * Timezone behavior:
   * - 'country' (default): uses Iran ('Asia/Tehran') for Persian, and each language's country timezone for other locales
   * - 'local': uses user's browser timezone
   * - explicit IANA timezone string e.g. 'Asia/Tehran', 'Europe/Berlin'
   */
  timeZone?: 'country' | 'local' | string;
  /** Fallback string when input is null/empty (default: '—') */
  emptyFallback?: string;
}

const REGION_TIMEZONE_OVERRIDES: Record<string, string> = {
  'en-gb': 'Europe/London',
  'en-au': 'Australia/Sydney',
  'en-ca': 'America/Toronto',
  'en-in': 'Asia/Kolkata',
  'en-nz': 'Pacific/Auckland',
  'en-ie': 'Europe/Dublin',
  'en-sg': 'Asia/Singapore',
  'pt-br': 'America/Sao_Paulo',
  'es-mx': 'America/Mexico_City',
  'es-ar': 'America/Argentina/Buenos_Aires',
  'es-co': 'America/Bogota',
  'es-cl': 'America/Santiago',
  'ar-ae': 'Asia/Dubai',
  'ar-eg': 'Africa/Cairo',
  'ar-iq': 'Asia/Baghdad',
  'ar-lb': 'Asia/Beirut',
  'ar-jo': 'Asia/Amman',
  'ar-kw': 'Asia/Kuwait',
  'ar-qa': 'Asia/Qatar',
  'ar-bh': 'Asia/Bahrain',
  'ar-om': 'Asia/Muscat',
  'ar-ma': 'Africa/Casablanca',
  'fr-ca': 'America/Toronto',
  'fr-ch': 'Europe/Zurich',
  'fr-be': 'Europe/Brussels',
  'de-ch': 'Europe/Zurich',
  'de-at': 'Europe/Vienna',
  'zh-tw': 'Asia/Taipei',
  'zh-hk': 'Asia/Hong_Kong',
};

/**
 * Parse any UTC Date / ISO string (including timezone-less SQL DATETIME2 strings) / epoch timestamp as a Date.
 */
export function parseUtcDateInput(dateValue: Date | string | number | null | undefined): Date | null {
  if (dateValue === null || dateValue === undefined || dateValue === '') {
    return null;
  }
  const dt = parseDateInput(dateValue);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/**
 * Resolve the canonical IANA country timezone for a language or region code (e.g. 'fa' -> 'Asia/Tehran', 'en-GB' -> 'Europe/London').
 */
export function getLanguageTimeZone(lang = 'fa'): string {
  const normalizedRegion = String(lang || '').trim().replace('_', '-').toLowerCase();
  if (REGION_TIMEZONE_OVERRIDES[normalizedRegion]) {
    return REGION_TIMEZONE_OVERRIDES[normalizedRegion];
  }
  const info = findLanguage(lang);
  if (info?.defaultTimeZone) return info.defaultTimeZone;
  return normalizeLanguageCode(lang, 'fa') === 'fa' ? 'Asia/Tehran' : 'UTC';
}

/**
 * Convert any Date / SQL string / timestamp into a canonical UTC ISO-8601 string ending in 'Z'.
 */
export function formatUtcIso(dateValue: Date | string | number | null | undefined): string | null {
  const dt = parseUtcDateInput(dateValue);
  return dt ? dt.toISOString() : null;
}

function resolveTimeZone(langCode: string, timeZoneOpt: LocalizedDateTimeOptions['timeZone']): string | undefined {
  if (timeZoneOpt === 'local') return undefined;
  if (timeZoneOpt && timeZoneOpt !== 'country') return timeZoneOpt;
  const normalizedRegion = String(langCode || '').trim().replace('_', '-').toLowerCase();
  if (REGION_TIMEZONE_OVERRIDES[normalizedRegion]) {
    return REGION_TIMEZONE_OVERRIDES[normalizedRegion];
  }
  const info = findLanguage(langCode);
  return info?.defaultTimeZone ?? (normalizeLanguageCode(langCode) === 'fa' ? 'Asia/Tehran' : undefined);
}

/**
 * Format any UTC Date / ISO string / timestamp according to the target language & country:
 * - Timezone-less ISO strings from SQL/API (e.g. "2026-12-04T23:13:22") are always parsed as UTC.
 * - For Persian (`fa` / `fa-IR`): returns Shahanshahi date & Iran time (`Asia/Tehran`) with Persian numerals by default.
 * - For any other language: returns date & time formatted in that language's locale, native calendar, and country timezone.
 */
export function formatLocalizedDateTime(
  dateValue: Date | string | number | null | undefined,
  lang = 'fa',
  options: LocalizedDateTimeOptions = {}
): string {
  const {
    includeDate = true,
    includeTime = true,
    includeSeconds = true,
    shahanshahiFormat = 1,
    nativeDigits = true,
    timeZone = 'country',
    emptyFallback = '—',
  } = options;

  if (dateValue === null || dateValue === undefined || dateValue === '') {
    return emptyFallback;
  }

  const dt = parseUtcDateInput(dateValue);
  if (!dt) {
    return String(dateValue);
  }

  const normalized = normalizeLanguageCode(lang, 'fa');
  const resolvedTz = resolveTimeZone(lang, timeZone);

  if (normalized === 'fa') {
    const tz = resolvedTz ?? 'Asia/Tehran';
    if (!includeDate && includeTime) {
      const p = getShahanshahiDateParts(dt, tz);
      const hh = String(p.hour).padStart(2, '0');
      const mi = String(p.minute).padStart(2, '0');
      const ss = String(p.second).padStart(2, '0');
      const tStr = includeSeconds ? `${hh}:${mi}:${ss}` : `${hh}:${mi}`;
      return nativeDigits ? toNativeDigits(tStr, 'fa') : tStr;
    }
    return miladiToShahanshahi(dt, {
      formatType: shahanshahiFormat,
      includeTime,
      includeSeconds,
      persianDigits: nativeDigits,
      timeZone: tz,
    });
  }

  const langInfo = findLanguage(lang);
  const rawTrimmed = String(lang || '').trim().replace('_', '-');
  const localeBase = rawTrimmed.includes('-') ? rawTrimmed : (langInfo?.regionCode ?? normalized);
  const locale =
    langInfo?.defaultCalendar && !localeBase.includes('-u-ca-')
      ? `${localeBase}-u-ca-${langInfo.defaultCalendar}`
      : localeBase;

  const intlOptions: Intl.DateTimeFormatOptions = {
    ...(resolvedTz ? { timeZone: resolvedTz } : {}),
  };

  if (includeDate) {
    intlOptions.year = 'numeric';
    intlOptions.month = '2-digit';
    intlOptions.day = '2-digit';
  }
  if (includeTime) {
    intlOptions.hour = '2-digit';
    intlOptions.minute = '2-digit';
    if (includeSeconds) intlOptions.second = '2-digit';
  }

  try {
    const formatted = new Intl.DateTimeFormat(locale, intlOptions).format(dt);
    return nativeDigits && langInfo?.hasNativeDigits
      ? toNativeDigits(formatted, langInfo.code)
      : formatted;
  } catch {
    try {
      const fallbackFormatted = new Intl.DateTimeFormat(localeBase, intlOptions).format(dt);
      return nativeDigits && langInfo?.hasNativeDigits
        ? toNativeDigits(fallbackFormatted, langInfo.code)
        : fallbackFormatted;
    } catch {
      return dt.toISOString();
    }
  }
}

/**
 * Convenience drop-in replacement for `formatDateTime(dateValue, lang)`.
 * Uses Shahanshahi calendar & Iran time when `lang` is Persian (`fa`), and native country calendar/locale otherwise.
 */
export function formatDateTime(
  dateValue: Date | string | number | null | undefined,
  lang = 'fa',
  options?: LocalizedDateTimeOptions
): string {
  return formatLocalizedDateTime(dateValue, lang, {
    includeDate: true,
    includeTime: true,
    ...options,
  });
}

/**
 * Format only the date part in Shahanshahi (for Persian) or the target country's locale & timezone.
 */
export function formatDate(
  dateValue: Date | string | number | null | undefined,
  lang = 'fa',
  options?: Omit<LocalizedDateTimeOptions, 'includeDate' | 'includeTime'>
): string {
  return formatLocalizedDateTime(dateValue, lang, {
    ...options,
    includeDate: true,
    includeTime: false,
  });
}

/**
 * Format only the time part in Iran time (for Persian) or the target country's timezone & locale.
 */
export function formatTime(
  dateValue: Date | string | number | null | undefined,
  lang = 'fa',
  options?: Omit<LocalizedDateTimeOptions, 'includeDate' | 'includeTime'>
): string {
  return formatLocalizedDateTime(dateValue, lang, {
    ...options,
    includeDate: false,
    includeTime: true,
  });
}

/**
 * Return the current year in Shahanshahi (for Persian) or the target country's calendar/locale.
 */
export function getLocalizedYear(lang = 'fa', dateInput: Date | string | number = new Date()): number | string {
  const normalized = normalizeLanguageCode(lang, 'fa');
  const dt = parseUtcDateInput(dateInput) ?? new Date();
  if (normalized === 'fa') {
    return toNativeDigits(getShahanshahiDateParts(dt, 'Asia/Tehran').year, 'fa');
  }
  const langInfo = findLanguage(lang);
  const rawTrimmed = String(lang || '').trim().replace('_', '-');
  const localeBase = rawTrimmed.includes('-') ? rawTrimmed : (langInfo?.regionCode ?? normalized);
  const locale = langInfo?.defaultCalendar ? `${localeBase}-u-ca-${langInfo.defaultCalendar}` : localeBase;
  const tz = resolveTimeZone(lang, 'country');
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      ...(tz ? { timeZone: tz } : {}),
    }).format(dt);
  } catch {
    return dt.getFullYear();
  }
}
