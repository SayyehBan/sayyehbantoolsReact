import { findLanguage, SUPPORTED_LANGUAGES } from '../languages/supportedLanguages';

const ALL_NATIVE_ZEROS: string[] = Array.from(
  new Set(
    SUPPORTED_LANGUAGES.map((l) => l.nativeDigitZero).filter(
      (z): z is string => Boolean(z)
    )
  )
);

/**
 * Convert digits of any supported script (Persian, Arabic, Devanagari, Bengali, Thai, etc.) into ASCII 0-9.
 */
export function toEnglishDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  let out = String(input);
  for (const zeroChar of ALL_NATIVE_ZEROS) {
    const baseCode = zeroChar.codePointAt(0)!;
    for (let d = 0; d <= 9; d++) {
      const nativeChar = String.fromCodePoint(baseCode + d);
      if (out.includes(nativeChar)) {
        out = out.split(nativeChar).join(String(d));
      }
    }
  }
  return out;
}

/**
 * Convert ASCII digits (0-9) into the native digits of a target language (if that language uses native digits).
 */
export function toNativeDigits(input: string | number | null | undefined, languageCode = 'fa'): string {
  if (input === null || input === undefined) return '';
  const str = String(input);
  const lang = findLanguage(languageCode);
  if (!lang?.nativeDigitZero) return str;

  const baseCode = lang.nativeDigitZero.codePointAt(0)!;
  return str.replace(/[0-9]/g, (d) => String.fromCodePoint(baseCode + Number(d)));
}

/**
 * Normalize characters and digits according to language rules (ported from SayehBanTools StringExtensions).
 */
export function normalizeByLanguage(
  input: string | null | undefined,
  languageCode = 'fa',
  convertToNativeDigits = true
): string {
  const lang = findLanguage(languageCode);
  if (!input) {
    return convertToNativeDigits ? (lang?.defaultDigit ?? '0') : '0';
  }

  let out = String(input);
  if (lang) {
    for (const [from, to] of Object.entries(lang.charReplacements)) {
      if (out.includes(from)) out = out.split(from).join(to);
    }
    if (!lang.preserveJoiners) {
      out = out.replace(/\u00A0/g, ' ').replace(/\u200C/g, ' ');
    }
  } else {
    out = out.replace(/\u00A0/g, ' ').replace(/\u200C/g, ' ');
  }

  out = convertToNativeDigits ? toNativeDigits(toEnglishDigits(out), languageCode) : toEnglishDigits(out);

  if (!convertToNativeDigits && lang?.code === 'fa') {
    out = out.replace(/٫/g, '.');
  }

  return out;
}

export function cleanString(input: string | null | undefined, languageCode = 'en'): string {
  if (!input) return '';
  return normalizeByLanguage(input, languageCode, false).trim();
}

export function en2Fa(input: string | number | null | undefined): string {
  return normalizeByLanguage(input === null || input === undefined ? '' : String(input), 'fa', true);
}

export function fa2En(input: string | number | null | undefined): string {
  return normalizeByLanguage(input === null || input === undefined ? '' : String(input), 'fa', false);
}

export function fixPersianChars(input: string | null | undefined): string {
  if (!input) return '';
  return normalizeByLanguage(input, 'fa', false);
}

export function toNumeric(value: number | string, languageCode = 'en'): string {
  const num = typeof value === 'number' ? value : Number(toEnglishDigits(value));
  if (!Number.isFinite(num)) return String(value);
  const lang = findLanguage(languageCode);
  const locale = lang?.regionCode ?? 'en-US';
  const formatted = new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(num);
  return lang?.hasNativeDigits ? toNativeDigits(formatted, lang.code) : formatted;
}

export function toCurrency(value: number | string, languageCode = 'en', currency?: string): string {
  const num = typeof value === 'number' ? value : Number(toEnglishDigits(value));
  if (!Number.isFinite(num)) return String(value);
  const lang = findLanguage(languageCode);
  const locale = lang?.regionCode ?? 'en-US';
  const resolvedCurrency = currency ?? (lang?.code === 'fa' ? 'IRR' : 'USD');
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: resolvedCurrency,
    maximumFractionDigits: 0,
  }).format(num);
  return lang?.hasNativeDigits ? toNativeDigits(formatted, lang.code) : formatted;
}

export function stripHtml(input: string | null | undefined): string {
  if (!input || !input.trim()) return '';
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&zwnj;/g, '\u200C')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&[a-zA-Z]+;/g, ' ')
    .trim();
}

export function slug(input: string | null | undefined): string {
  return input ? input.replace(/\s+/g, '-') : '';
}

export function removeSlug(input: string | null | undefined): string {
  return input ? input.replace(/-/g, ' ') : '';
}

export function hasValue(input: string | null | undefined, ignoreWhiteSpace = true): boolean {
  if (input === null || input === undefined) return false;
  return ignoreWhiteSpace ? input.trim().length > 0 : input.length > 0;
}

export function nullIfEmpty(input: string | null | undefined): string | null {
  return !input || input.length === 0 ? null : input;
}

export function cleanCellValue(input: string | null | undefined): string {
  if (!input) return '';
  return input.replace(/[\t\r\n]+/g, ' ');
}

export function anonymousIP(ip: string | null | undefined): string {
  return ip ? ip.replace(/::1/g, '127.0.0.1') : '';
}

export function removeSeparators(input: string | null | undefined): string {
  return input ? input.replace(/[,./]/g, '') : '';
}

/**
 * Sanitize text for dynamic SQL / SP inputs (ported from SafeSqlTextCleaner.cs).
 */
export function cleanForSql(input: string | null | undefined, preserveNewLines = false): string {
  if (!input || !input.trim()) return '';
  let out = input.trim();
  const escapeMap: Array<[string, string]> = [
    ["'", "''"],
    ['"', '""'],
    [';--', '; --'],
    ['--', '––'],
    ['/*', '/ *'],
    ['*/', '* /'],
    [';', '؛'],
    ['\0', ''],
    ['\b', ''],
    ['\f', ''],
  ];
  for (const [k, v] of escapeMap) {
    out = out.split(k).join(v);
  }
  out = out.split('*').join('×').split('-').join('–');
  out = out.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!preserveNewLines) {
    out = out.replace(/\n/g, ' ');
  }
  out = out.replace(/\t/g, ' ').replace(/ {2,}/g, ' ');
  return out.trim();
}

export function escapeSingleQuote(input: string | null | undefined): string {
  return input ? input.replace(/'/g, "''") : '';
}
