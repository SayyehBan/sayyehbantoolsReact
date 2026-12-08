import { findLanguage, SUPPORTED_LANGUAGES_FALLBACK } from './supportedLanguages';
import { normalizeLanguageCode } from './validateLanguage';

export interface TranslationLanguageRecord {
  languageID?: number;
  languageCode: string;
  languageCodeRegion?: string;
  localizedLanguageNames?: string;
  languageName?: string;
  textDirection?: string;
}

export interface TranslationLanguageOption {
  code: string;
  regionCode?: string;
  nativeName: string;
  localizedName: string;
  label: string;
  searchText: string;
  textDirection: 'rtl' | 'ltr';
  isTranslated: boolean;
  raw: TranslationLanguageRecord;
}

export interface BuildTranslationLanguageOptionsParams {
  languages?: readonly TranslationLanguageRecord[];
  localizedLanguages?: readonly TranslationLanguageRecord[];
  /** Additional localized records (e.g. English/Persian fallback names) indexed for multi-language search. */
  extraLocalizedLanguages?: readonly TranslationLanguageRecord[];
  extraLanguages?: readonly TranslationLanguageRecord[];
  translatedLanguageCodes?: readonly string[];
  /** true = show all languages; false = show only untranslated languages */
  showAllLanguages?: boolean;
}

export interface BuildTranslationLanguageOptionsResult {
  options: TranslationLanguageOption[];
  totalCount: number;
  translatedCount: number;
  untranslatedCount: number;
}

/**
 * Normalize text for cross-script/keyboard-tolerant language search (e.g. Arabic ي/ك -> Persian ی/ک).
 */
export function normalizeLanguageSearchText(value?: string | null): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\u064A/g, '\u06CC')
    .replace(/\u0649/g, '\u06CC')
    .replace(/\u0643/g, '\u06A9')
    .replace(/\u06BE/g, '\u0647');
}

/**
 * Build searchable language options supporting Boolean filtering:
 * - showAllLanguages = true  -> all languages (marked with isTranslated)
 * - showAllLanguages = false -> only languages not yet present in translatedLanguageCodes
 */
export function buildTranslationLanguageOptions({
  languages = [],
  localizedLanguages = [],
  extraLocalizedLanguages = [],
  extraLanguages = [],
  translatedLanguageCodes = [],
  showAllLanguages = true,
}: BuildTranslationLanguageOptionsParams): BuildTranslationLanguageOptionsResult {
  const translatedSet = new Set<string>();
  for (const rawCode of translatedLanguageCodes) {
    const clean = normalizeLanguageCode(rawCode, '');
    if (clean) translatedSet.add(clean);
  }

  const localizedMap = new Map<string, TranslationLanguageRecord>();
  for (const item of localizedLanguages) {
    const clean = normalizeLanguageCode(item?.languageCode, '');
    if (clean && !localizedMap.has(clean)) {
      localizedMap.set(clean, item);
    }
  }

  const extraNamesByCode = new Map<string, string[]>();
  for (const item of extraLocalizedLanguages) {
    const clean = normalizeLanguageCode(item?.languageCode, '');
    if (!clean) continue;
    const list = extraNamesByCode.get(clean) ?? [];
    if (item.languageName) list.push(item.languageName);
    if (item.localizedLanguageNames) list.push(item.localizedLanguageNames);
    if (item.languageCodeRegion) list.push(item.languageCodeRegion);
    extraNamesByCode.set(clean, list);
  }

  const baseSource =
    Array.isArray(languages) && languages.length > 0
      ? languages
      : SUPPORTED_LANGUAGES_FALLBACK;

  const baseDeduped = new Map<string, TranslationLanguageRecord>();
  for (const item of baseSource) {
    const clean = normalizeLanguageCode(item?.languageCode, '');
    if (clean && !baseDeduped.has(clean)) {
      baseDeduped.set(clean, item);
    }
  }

  let translatedCount = 0;
  for (const code of baseDeduped.keys()) {
    if (translatedSet.has(code)) translatedCount += 1;
  }
  const totalCount = baseDeduped.size;
  const untranslatedCount = Math.max(0, totalCount - translatedCount);

  const combined = new Map<string, TranslationLanguageRecord>(baseDeduped);
  for (const item of extraLanguages) {
    const clean = normalizeLanguageCode(item?.languageCode, '');
    if (clean && !combined.has(clean)) {
      combined.set(clean, item);
    }
  }

  const options: TranslationLanguageOption[] = [];
  for (const [code, item] of combined.entries()) {
    const isTranslated = translatedSet.has(code);
    if (!showAllLanguages && isTranslated) {
      continue;
    }

    const fallbackMeta = findLanguage(code);
    const localizedRec = localizedMap.get(code);

    // `localizedLanguageNames` is the native name (e.g. "עברית"), while `languageName` is the translated name in active UI language (e.g. "عبری").
    const nativeName =
      item.localizedLanguageNames ||
      localizedRec?.localizedLanguageNames ||
      item.languageName ||
      fallbackMeta?.nativeName ||
      code;
    const localizedName =
      localizedRec?.languageName ||
      item.languageName ||
      '';
    const regionCode =
      item.languageCodeRegion ||
      localizedRec?.languageCodeRegion ||
      fallbackMeta?.regionCode;
    const textDirection: 'rtl' | 'ltr' =
      (
        item.textDirection ||
        localizedRec?.textDirection ||
        fallbackMeta?.textDirection ||
        'ltr'
      ).toLowerCase() === 'rtl'
        ? 'rtl'
        : 'ltr';

    const label =
      localizedName && localizedName !== nativeName
        ? `${nativeName} — ${localizedName} (${code})`
        : `${nativeName} (${code})`;

    const extraNames = extraNamesByCode.get(code) ?? [];
    const rawParts = [
      code,
      code.toUpperCase(),
      regionCode,
      nativeName,
      localizedName,
      item.languageName,
      localizedRec?.languageName,
      localizedRec?.localizedLanguageNames,
      fallbackMeta?.nativeName,
      fallbackMeta?.persianName,
      ...extraNames,
    ].filter(Boolean) as string[];

    const normalizedParts = rawParts.map((p) => normalizeLanguageSearchText(p));
    const searchText = Array.from(new Set([...rawParts, ...normalizedParts])).join(' ');

    options.push({
      code,
      regionCode,
      nativeName,
      localizedName,
      label,
      searchText,
      textDirection,
      isTranslated,
      raw: item,
    });
  }

  return {
    options,
    totalCount,
    translatedCount,
    untranslatedCount,
  };
}
