import { useEffect, useState } from 'react';
import FlagIranSvg from '../assets/Flag_Iran.svg';
import FlagUnSvg from '../assets/flags/un.svg';
import { findLanguage } from '../languages/supportedLanguages';

export const FLAG_IRAN_SRC: string = FlagIranSvg;
export const FLAG_UN_SRC: string = FlagUnSvg;

let cachedFlagMap: Record<string, string> | null = null;
let loadPromise: Promise<Record<string, string>> | null = null;

export function loadBundledFlagMap(): Promise<Record<string, string>> {
  if (cachedFlagMap) {
    return Promise.resolve(cachedFlagMap);
  }
  if (!loadPromise) {
    loadPromise = import('../assets/flags/flagMap')
      .then((mod) => {
        cachedFlagMap = mod.BUNDLED_FLAG_SVGS || mod.default || {};
        return cachedFlagMap;
      })
      .catch(() => {
        cachedFlagMap = { fa: FlagIranSvg, ir: FlagIranSvg, un: FlagUnSvg };
        return cachedFlagMap;
      });
  }
  return loadPromise;
}

// Kick off background chunk preload in browser environments
if (typeof window !== 'undefined') {
  loadBundledFlagMap();
}

export function isIranOrPersianCode(
  languageCode?: string | null,
  regionCode?: string | null,
  countryCode?: string | null
): boolean {
  const cc = (countryCode || '').trim().toLowerCase();
  if (cc === 'ir' || cc === 'fa') return true;

  const lang = (languageCode || '').trim().toLowerCase();
  if (lang === 'fa' || lang.startsWith('fa-') || lang.startsWith('fa_')) {
    return true;
  }

  const reg = (regionCode || '').trim().toLowerCase();
  if (reg === 'ir' || reg === 'fa' || reg === 'fa-ir' || reg === 'fa_ir') {
    return true;
  }
  if (reg.includes('-') || reg.includes('_')) {
    const tail = reg.split(/[-_]/).pop()?.trim();
    if (tail === 'ir') return true;
  }

  return false;
}

export function resolveFlagCountryCode(
  input?:
    | string
    | null
    | {
        countryCode?: string | null;
        regionCode?: string | null;
        languageCode?: string | null;
      },
  legacyLanguageCode?: string | null
): string {
  let countryCode: string | null | undefined;
  let regionCode: string | null | undefined;
  let languageCode: string | null | undefined;

  if (typeof input === 'object' && input !== null) {
    countryCode = input.countryCode;
    regionCode = input.regionCode;
    languageCode = input.languageCode;
  } else {
    regionCode = input;
    languageCode = legacyLanguageCode;
  }

  if (isIranOrPersianCode(languageCode, regionCode, countryCode)) {
    return 'IR';
  }

  const explicitCc = (countryCode || '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(explicitCc) && !['UN', 'XX', 'ZZ', 'T1', 'A1', 'A2', 'O1'].includes(explicitCc)) {
    return explicitCc;
  }
  if (/^[A-Z]{2}-[A-Z]{2,3}$/.test(explicitCc)) {
    return explicitCc;
  }

  const reg = (regionCode || '').trim();
  if (reg) {
    const regUpper = reg.toUpperCase();
    if (/^[A-Z]{2}$/.test(regUpper) && regUpper !== 'UN') {
      return regUpper;
    }
    if (reg.includes('-') || reg.includes('_')) {
      const parts = reg.split(/[-_]/).filter(Boolean);
      const tail = parts[parts.length - 1]?.trim().toUpperCase();
      if (tail && /^[A-Z]{2}$/.test(tail)) {
        return tail;
      }
    }
  }

  const lang = (languageCode || '').trim();
  if (lang) {
    const info = findLanguage(lang);
    if (info?.regionCode) {
      const tail = info.regionCode.split(/[-_]/).pop()?.trim().toUpperCase();
      if (tail && /^[A-Z]{2}$/.test(tail)) {
        return tail;
      }
    }
    const langUpper = lang.toUpperCase();
    if (/^[A-Z]{2}$/.test(langUpper)) {
      return langUpper;
    }
  }

  return 'UN';
}

export function getBundledFlagSrcSync(
  countryCode: string,
  iranFlagSrc?: string
): string | null {
  const key = countryCode.trim().toLowerCase();
  if (key === 'ir' || key === 'fa') {
    return iranFlagSrc || FlagIranSvg;
  }
  if (key === 'un' || !key) {
    return FlagUnSvg;
  }
  return cachedFlagMap?.[key] ?? null;
}

export function useBundledFlagSrc(
  countryCode: string,
  iranFlagSrc?: string
): string {
  const key = countryCode.trim().toLowerCase();
  const syncSrc = getBundledFlagSrcSync(key, iranFlagSrc);
  const [resolvedSrc, setResolvedSrc] = useState<string>(
    syncSrc || FlagUnSvg
  );

  useEffect(() => {
    const immediate = getBundledFlagSrcSync(key, iranFlagSrc);
    if (immediate) {
      setResolvedSrc(immediate);
      return;
    }

    let cancelled = false;
    loadBundledFlagMap().then((map) => {
      if (cancelled) return;
      setResolvedSrc(map[key] || FlagUnSvg);
    });
    return () => {
      cancelled = true;
    };
  }, [key, iranFlagSrc]);

  return syncSrc || resolvedSrc || FlagUnSvg;
}
