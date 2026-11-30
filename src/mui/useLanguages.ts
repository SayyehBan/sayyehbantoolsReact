import { SUPPORTED_LANGUAGES_FALLBACK } from '../languages/supportedLanguages';

export interface LanguageRecord {
  languageID?: number;
  languageCode: string;
  languageCodeRegion?: string;
  localizedLanguageNames?: string;
  languageName?: string;
  textDirection?: string;
}

export function resolveLanguagesList(
  fetchedLanguages?: readonly LanguageRecord[] | null,
  fallbackLanguages: readonly LanguageRecord[] = SUPPORTED_LANGUAGES_FALLBACK
) {
  const languages =
    Array.isArray(fetchedLanguages) && fetchedLanguages.length > 0
      ? fetchedLanguages
      : fallbackLanguages;

  const languageCodes = languages.map((lang) => lang.languageCode);

  const getDirection = (langCode: string): 'rtl' | 'ltr' => {
    const lang = languages.find((l) => l.languageCode === langCode);
    return lang?.textDirection?.toLowerCase() === 'rtl' ? 'rtl' : 'ltr';
  };

  return { languages, languageCodes, getDirection };
}
