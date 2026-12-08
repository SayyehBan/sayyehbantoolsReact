import React from 'react';
import ReactCountryFlag from 'react-country-flag';
import {
  FLAG_IRAN_SRC,
  FLAG_UN_SRC,
  isIranOrPersianCode,
  resolveFlagCountryCode,
} from './flagRegistry';

export { FLAG_IRAN_SRC, resolveFlagCountryCode };

const NON_ISO_FALLBACK_CODES = new Set(['UN', 'XX', 'ZZ', 'T1', 'A1', 'A2', 'O1']);

export function getCountryCodeFromRegion(
  region?: string | null,
  languageCode?: string | null
): string {
  return resolveFlagCountryCode({ regionCode: region, languageCode });
}

export function isIranOrPersianLanguage(
  languageCode?: string | null,
  regionCode?: string | null,
  countryCode?: string | null
): boolean {
  return isIranOrPersianCode(languageCode, regionCode, countryCode);
}

export interface LanguageFlagProps {
  countryCode?: string | null;
  languageCode?: string | null;
  regionCode?: string | null;
  iranFlagSrc?: string;
  size?: number;
  width?: number;
  height?: number;
  alt?: string;
  title?: string;
  style?: React.CSSProperties;
}

/**
 * Shared flag renderer inside @sayyehban/sayyehbantools.
 * Always renders Flag_Iran.svg for `fa` / `fa-*` / `IR`, and uses `react-country-flag`
 * (`svg`) for all other ISO country codes.
 */
export const LanguageFlag: React.FC<LanguageFlagProps> = ({
  countryCode,
  languageCode,
  regionCode,
  iranFlagSrc,
  size,
  width,
  height,
  alt,
  title,
  style,
}) => {
  const resolvedCode = resolveFlagCountryCode({
    countryCode,
    regionCode,
    languageCode,
  });

  const computedHeight = height ?? size ?? 18;
  const computedWidth =
    width ?? (size ? Math.round((size * 4) / 3) : 24);

  const flagStyle: React.CSSProperties = {
    width: computedWidth,
    height: computedHeight,
    borderRadius: 4,
    objectFit: 'cover',
    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
    flexShrink: 0,
    display: 'inline-block',
    ...style,
  };

  if (resolvedCode === 'IR') {
    return (
      <img
        src={iranFlagSrc || FLAG_IRAN_SRC}
        alt={alt || 'Iran'}
        title={title || alt || 'IR'}
        style={flagStyle}
      />
    );
  }

  const normalizedUpper = resolvedCode.trim().toUpperCase();
  const baseCountry = normalizedUpper.includes('-')
    ? normalizedUpper.split('-')[0]
    : normalizedUpper;

  if (!/^[A-Z]{2}$/.test(baseCountry) || NON_ISO_FALLBACK_CODES.has(baseCountry)) {
    return (
      <img
        src={FLAG_UN_SRC}
        alt={alt || languageCode || resolvedCode}
        title={title || alt || resolvedCode}
        style={flagStyle}
      />
    );
  }

  return (
    <ReactCountryFlag
      countryCode={baseCountry}
      svg
      style={flagStyle}
      aria-label={alt || languageCode || baseCountry}
      title={title || alt || baseCountry}
    />
  );
};

export const CountryFlag = LanguageFlag;

export default LanguageFlag;
