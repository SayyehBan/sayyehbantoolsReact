/**
 * Normalize a language or locale string (e.g. "fa-IR" -> "fa") to a 2-letter lowercase code.
 */
export function normalizeLanguageCode(lang?: string | null, fallback = 'en'): string {
  const clean = String(lang || fallback)
    .trim()
    .slice(0, 2)
    .toLowerCase();
  return /^[a-z]{2}$/.test(clean) ? clean : fallback;
}

/**
 * Validate that a language code is strictly 2 ASCII letters.
 */
export function isValidLanguageCodeFormat(languageCode: string | null | undefined): boolean {
  if (!languageCode || languageCode.length !== 2) return false;
  return /^[a-zA-Z]{2}$/.test(languageCode);
}

/**
 * Throw an Error if the language code does not match the 2-letter ISO 639-1 format.
 */
export function validateLanguageCodeFormat(languageCode: string | null | undefined, message?: string): void {
  if (!isValidLanguageCodeFormat(languageCode)) {
    throw new Error(message ?? 'کد زبان باید دقیقاً دو کاراکتر انگلیسی حروفی باشد.');
  }
}
