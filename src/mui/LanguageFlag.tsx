import React from 'react';
import {
  FLAG_IRAN_SRC,
  FLAG_UN_SRC,
  isIranOrPersianCode,
  resolveFlagCountryCode,
  useBundledFlagSrc,
} from './flagRegistry';

export { FLAG_IRAN_SRC, resolveFlagCountryCode };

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
 * Shared offline bundled flag renderer inside @sayyehban/sayyehbantools.
 * Always renders Flag_Iran.svg for `fa` / `fa-*` / `IR`, and uses bundled 4x3 SVG flags
 * for all countries with zero external CDN requests.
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

  const src = useBundledFlagSrc(resolvedCode, iranFlagSrc);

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

  return (
    <img
      src={src || FLAG_UN_SRC}
      alt={alt || (resolvedCode === 'IR' ? 'Iran' : languageCode || resolvedCode)}
      title={title || alt || resolvedCode}
      style={flagStyle}
    />
  );
};

export const CountryFlag = LanguageFlag;

export default LanguageFlag;
