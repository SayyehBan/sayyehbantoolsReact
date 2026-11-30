import { useEffect, useMemo, useState } from 'react';
import {
  formatDate,
  formatDateTime,
  formatTime,
  LocalizedDateTimeOptions,
} from '../dateTime/localeDateTime';

export function useLocalizedDateTime(
  dateValue: Date | string | number | null | undefined,
  lang = 'fa',
  options?: LocalizedDateTimeOptions
) {
  return useMemo(
    () => ({
      dateTime: formatDateTime(dateValue, lang, options),
      date: formatDate(dateValue, lang, options),
      time: formatTime(dateValue, lang, options),
    }),
    [
      dateValue,
      lang,
      options?.includeDate,
      options?.includeTime,
      options?.includeSeconds,
      options?.shahanshahiFormat,
      options?.nativeDigits,
      options?.timeZone,
      options?.emptyFallback,
    ]
  );
}

/**
 * Live ticking localized clock:
 * - For Persian (`fa`), ticks in Shahanshahi date + Iran time (`Asia/Tehran`).
 * - For any other language, ticks in that country's locale, calendar, and timezone.
 */
export function useLiveClock(
  lang = 'fa',
  intervalMs = 1000,
  options?: LocalizedDateTimeOptions
) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return useLocalizedDateTime(now, lang, options);
}
