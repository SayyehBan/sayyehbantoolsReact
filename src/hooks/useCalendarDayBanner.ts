import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type CalendarApiRequestOptions,
  type CalendarDayBannerData,
  fetchCalendarDayBannerInfo,
  formatCalendarBannerText,
} from '../dateTime/calendarApi';
import { getLanguageTimeZone } from '../dateTime/localeDateTime';

export interface UseCalendarDayBannerResult {
  bannerText: string;
  data: CalendarDayBannerData | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

function getDateKeyInTimeZone(timeZone: string, date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * هوک React برای دریافت خودکار تقویم روز و مناسبت‌ها از API_Calendar برحسب کد زبان
 * - تغییر روز و عبور از نیمه‌شب (00:00) را به‌صورت خودکار تشخیص داده و بنر را بدون رفرش صفحه بروزرسانی می‌کند.
 * - تغییرات مناسبت‌ها را از طریق SignalR، بازگشت به تب و بازخوانی دوره‌ای به‌صورت زنده دریافت می‌کند.
 */
export function useCalendarDayBanner(
  apiUrl: string,
  languageCode = 'fa',
  options: Omit<CalendarApiRequestOptions, 'signal'> = {}
): UseCalendarDayBannerResult {
  const [data, setData] = useState<CalendarDayBannerData | null>(null);
  const [bannerText, setBannerText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(Boolean(apiUrl && apiUrl.trim()));
  const [error, setError] = useState<string | null>(null);

  const timeZone = getLanguageTimeZone(languageCode);
  const lastDayKeyRef = useRef<string>(getDateKeyInTimeZone(timeZone));
  const hasLoadedOnceRef = useRef(false);

  const utcIso =
    options.utcDate instanceof Date
      ? options.utcDate.toISOString()
      : options.utcDate;

  const refreshIntervalMs = options.refreshIntervalMs ?? 60_000;
  const enableRealtime = options.enableRealtime ?? true;

  const load = useCallback(
    async (signal?: AbortSignal, silent = false) => {
      if (!apiUrl || !apiUrl.trim()) {
        setData(null);
        setBannerText('');
        setLoading(false);
        return;
      }
      if (!silent || !hasLoadedOnceRef.current) {
        setLoading(true);
      }
      setError(null);
      try {
        const res = await fetchCalendarDayBannerInfo(apiUrl, languageCode, {
          countryNameId: options.countryNameId,
          utcDate: utcIso,
          nativeDigits: options.nativeDigits,
          includeHolidayTag: options.includeHolidayTag,
          fetcher: options.fetcher,
          signal,
        });
        lastDayKeyRef.current = getDateKeyInTimeZone(timeZone);
        hasLoadedOnceRef.current = true;
        if (res) {
          setData(res);
          setBannerText(
            formatCalendarBannerText(
              res,
              options.nativeDigits ?? false,
              options.includeHolidayTag ?? true
            )
          );
        } else {
          setData(null);
          setBannerText('');
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [
      apiUrl,
      languageCode,
      timeZone,
      options.countryNameId,
      utcIso,
      options.nativeDigits,
      options.includeHolidayTag,
      options.fetcher,
    ]
  );

  useEffect(() => {
    hasLoadedOnceRef.current = false;
    lastDayKeyRef.current = getDateKeyInTimeZone(timeZone);
    const controller = new AbortController();
    void load(controller.signal, false);
    return () => controller.abort();
  }, [load, timeZone]);

  // Automatic midnight rollover detection + periodic background sync + tab focus refresh (only for live "today" mode)
  useEffect(() => {
    if (!apiUrl || !apiUrl.trim() || utcIso) return;
    if (typeof window === 'undefined') return;

    const midnightCheckId = window.setInterval(() => {
      const currentDayKey = getDateKeyInTimeZone(timeZone);
      if (currentDayKey !== lastDayKeyRef.current) {
        lastDayKeyRef.current = currentDayKey;
        void load(undefined, true);
      }
    }, 5_000);

    const periodicId =
      refreshIntervalMs > 0
        ? window.setInterval(() => {
            void load(undefined, true);
          }, refreshIntervalMs)
        : null;

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void load(undefined, true);
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(midnightCheckId);
      if (periodicId !== null) window.clearInterval(periodicId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [apiUrl, utcIso, timeZone, refreshIntervalMs, load]);

  // Live SignalR subscription so occasion/calendar edits appear instantly without page reload
  useEffect(() => {
    if (!enableRealtime || !apiUrl || !apiUrl.trim() || utcIso) return;
    let disposed = false;
    let connection: { stop: () => Promise<void> } | null = null;
    const cleanBase = apiUrl.trim().replace(/\/+$/, '');

    // @ts-ignore - @microsoft/signalr is an optional peerDependency provided by host apps
    import('@microsoft/signalr')
      .then(({ HubConnectionBuilder, LogLevel }: any) => {
        if (disposed) return;
        const conn = new HubConnectionBuilder()
          .withUrl(`${cleanBase}/hubs/calendar`)
          .withAutomaticReconnect()
          .configureLogging(LogLevel.None)
          .build();

        const onChanged = () => {
          if (!disposed) {
            void load(undefined, true);
          }
        };

        conn.on('CalendarChanged', onChanged);
        conn.start().catch(() => {});
        connection = conn;
      })
      .catch(() => {});

    return () => {
      disposed = true;
      if (connection) {
        connection.stop().catch(() => {});
      }
    };
  }, [enableRealtime, apiUrl, utcIso, load]);

  const refresh = useCallback(() => load(undefined, false), [load]);

  return { bannerText, data, loading, error, refresh };
}
