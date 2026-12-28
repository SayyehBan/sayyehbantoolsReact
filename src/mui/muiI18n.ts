import { useTranslation } from 'react-i18next';
import { findLanguage } from '../languages/supportedLanguages';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { BUILTIN_MUI_TRANSLATIONS } from './muiTranslations';

export type MuiTranslateVars = Record<string, string | number | undefined>;

/**
 * Formats integer/decimal counts with 3-digit thousands separators (e.g. 2473492 -> 2,473,492).
 */
export function formatGroupedCount(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '0';
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value);
  return num.toLocaleString('en-US');
}

function interpolateVars(template: string, vars?: MuiTranslateVars): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

/**
 * Shared 99-language translator hook for SayehBan MUI package components.
 * Priority:
 *  1. Host app's i18next translation resource for the active language (99 languages)
 *  2. Built-in multi-language dictionary shipped in sayyehbantools
 *  3. i18next fallback / explicit Persian or English default
 */
export function useMuiTranslator(
  explicitLang?: string,
  fallbackDirection: 'rtl' | 'ltr' = 'ltr'
) {
  const { t, i18n } = useTranslation();

  const rawLang =
    explicitLang ||
    (i18n && typeof i18n.language === 'string' && i18n.language) ||
    (fallbackDirection === 'rtl' ? 'fa' : 'en');

  const lang = normalizeLanguageCode(rawLang, fallbackDirection === 'rtl' ? 'fa' : 'en');
  const langMeta = findLanguage(lang);
  const isRtl = langMeta ? langMeta.isRtl : fallbackDirection === 'rtl';

  const mt = (
    key: string,
    fallbackFa: string,
    fallbackEn: string,
    vars?: MuiTranslateVars
  ): string => {
    // 1. Check host i18next exact bundle for active language
    if (i18n && typeof i18n.getResource === 'function') {
      const exactRes = i18n.getResource(lang, 'translation', key);
      if (typeof exactRes === 'string' && exactRes.trim().length > 0) {
        return interpolateVars(t(key, vars as Record<string, unknown>) as string, vars);
      }
    }

    // 2. Check built-in package translations for active language
    const builtIn = BUILTIN_MUI_TRANSLATIONS[lang]?.[key];
    if (typeof builtIn === 'string' && builtIn.trim().length > 0) {
      return interpolateVars(builtIn, vars);
    }

    // 3. Check i18next fallback (if host defined custom key in fallbackLng)
    if (i18n && typeof i18n.exists === 'function' && i18n.exists(key)) {
      const resolved = t(key, vars as Record<string, unknown>) as string;
      if (resolved && resolved !== key) {
        return interpolateVars(resolved, vars);
      }
    }

    // 4. Final fallback to Persian / English
    const base = lang === 'fa' ? fallbackFa : fallbackEn;
    return interpolateVars(base, vars);
  };

  return { lang, isRtl, isFa: lang === 'fa', mt };
}
