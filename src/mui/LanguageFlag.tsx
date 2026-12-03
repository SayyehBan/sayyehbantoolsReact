import React from 'react';
import ReactCountryFlag from 'react-country-flag';
import FlagIranSvg from '../assets/Flag_Iran.svg';

export const FLAG_IRAN_SRC: string = FlagIranSvg;

export function getCountryCodeFromRegion(
  region?: string | null,
  languageCode?: string | null
): string {
  const code = (languageCode || '').trim().toLowerCase();
  if (code === 'fa' || code.startsWith('fa-') || code.startsWith('fa_')) {
    return 'IR';
  }
  if (region && (region.includes('-') || region.includes('_'))) {
    const parts = region.split(/[-_]/);
    const tail = parts[parts.length - 1]?.trim().toUpperCase();
    if (tail && tail.length === 2) return tail;
  }
  return 'UN';
}

export function isIranOrPersianLanguage(
  languageCode?: string | null,
  regionCode?: string | null
): boolean {
  const code = (languageCode || '').trim().toLowerCase();
  if (code === 'fa' || code.startsWith('fa-') || code.startsWith('fa_')) {
    return true;
  }
  return getCountryCodeFromRegion(regionCode, languageCode) === 'IR';
}

export interface LanguageFlagProps {
  languageCode?: string | null;
  regionCode?: string | null;
  iranFlagSrc?: string;
  width?: number;
  height?: number;
  alt?: string;
  style?: React.CSSProperties;
}

/**
 * Shared flag renderer that always renders the official SayehBan Flag_Iran.svg
 * whenever the language code is `fa` (or region is `IR`).
 */
export const LanguageFlag: React.FC<LanguageFlagProps> = ({
  languageCode,
  regionCode,
  iranFlagSrc,
  width = 24,
  height = 18,
  alt,
  style,
}) => {
  const countryCode = getCountryCodeFromRegion(regionCode, languageCode);
  const flagStyle: React.CSSProperties = {
    width,
    height,
    borderRadius: 4,
    objectFit: 'cover',
    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
    flexShrink: 0,
    display: 'inline-block',
    ...style,
  };

  if (isIranOrPersianLanguage(languageCode, regionCode)) {
    return (
      <img
        src={iranFlagSrc || FLAG_IRAN_SRC}
        alt={alt || 'Iran'}
        style={flagStyle}
      />
    );
  }

  return (
    <ReactCountryFlag
      countryCode={countryCode}
      svg
      style={flagStyle}
      aria-label={alt || languageCode || countryCode}
    />
  );
};

export default LanguageFlag;
