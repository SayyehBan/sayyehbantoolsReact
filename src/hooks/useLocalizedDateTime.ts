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

export interface UseLiveClockOptions extends LocalizedDateTimeOptions {
  languageCode?: string;
  intervalMs?: number;
}

/**
 * Live ticking localized clock:
 * - For Persian (`fa`), ticks in Shahanshahi date + Iran time (`Asia/Tehran`).
 * - For any other language or explicit `timeZone`, ticks in that country's locale, calendar, and timezone.
 */
export function useLiveClock(
  langOrOptions: string | UseLiveClockOptions = 'fa',
  intervalMsOrOptions: number | LocalizedDateTimeOptions = 1000,
  options?: LocalizedDateTimeOptions
) {
  const objectFirstArg =
    typeof langOrOptions === 'object' && langOrOptions !== null ? langOrOptions : null;
  const resolvedLang = objectFirstArg
    ? (objectFirstArg.languageCode || 'fa')
    : (typeof langOrOptions === 'string' && langOrOptions ? langOrOptions : 'fa');

  const rawInterval = objectFirstArg?.intervalMs ?? intervalMsOrOptions;
  const resolvedIntervalMs =
    typeof rawInterval === 'number' && Number.isFinite(rawInterval) && rawInterval >= 100
      ? rawInterval
      : 1000;

  const resolvedOptions: LocalizedDateTimeOptions | undefined = objectFirstArg
    ? objectFirstArg
    : typeof intervalMsOrOptions === 'object' && intervalMsOrOptions !== null
      ? intervalMsOrOptions
      : options;

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), resolvedIntervalMs);
    return () => clearInterval(timer);
  }, [resolvedIntervalMs]);

  return useLocalizedDateTime(now, resolvedLang, resolvedOptions);
}
