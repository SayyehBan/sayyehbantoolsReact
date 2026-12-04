import React from 'react';
import {
  formatLocalizedDateTime,
  formatUtcIso,
  getLanguageTimeZone,
  LocalizedDateTimeOptions,
} from '../dateTime/localeDateTime';

export interface LocalizedDateTimeProps extends LocalizedDateTimeOptions {
  /** UTC Date, ISO string (with or without Z), or epoch timestamp */
  value: Date | string | number | null | undefined;
  /** Target language or region code (e.g. 'fa', 'en', 'de', 'ar', 'ja') */
  languageCode?: string;
  /** Show a hover tooltip containing the raw UTC ISO timestamp & target country timezone (default: true) */
  showUtcTooltip?: boolean;
  /** Optional custom className */
  className?: string;
  /** Optional inline styles */
  style?: React.CSSProperties;
}

/**
 * Reusable React component that converts any UTC date/time from SQL/API into the active
 * site language's country timezone, calendar, and numeral system.
 */
export const LocalizedDateTime: React.FC<LocalizedDateTimeProps> = ({
  value,
  languageCode = 'fa',
  showUtcTooltip = true,
  className,
  style,
  includeDate = true,
  includeTime = true,
  includeSeconds = true,
  shahanshahiFormat = 1,
  nativeDigits = true,
  timeZone = 'country',
  emptyFallback = '—',
}) => {
  const formatted = formatLocalizedDateTime(value, languageCode, {
    includeDate,
    includeTime,
    includeSeconds,
    shahanshahiFormat,
    nativeDigits,
    timeZone,
    emptyFallback,
  });

  const utcIso = showUtcTooltip ? formatUtcIso(value) : null;
  const resolvedTz =
    timeZone === 'country'
      ? getLanguageTimeZone(languageCode)
      : timeZone === 'local'
        ? 'Browser Local'
        : timeZone;

  const title = utcIso ? `UTC: ${utcIso} | ${resolvedTz}` : undefined;

  return (
    <span className={className} style={style} title={title}>
      {formatted}
    </span>
  );
};

export default LocalizedDateTime;
