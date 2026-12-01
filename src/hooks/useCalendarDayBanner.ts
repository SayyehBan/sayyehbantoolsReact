import { useCallback, useEffect, useState } from 'react';
import {
  type CalendarApiRequestOptions,
  type CalendarDayBannerData,
  fetchCalendarDayBannerInfo,
  formatCalendarBannerText,
} from '../dateTime/calendarApi';

export interface UseCalendarDayBannerResult {
  bannerText: string;
  data: CalendarDayBannerData | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * هوک React برای دریافت خودکار تقویم روز و مناسبت‌ها از API_Calendar برحسب کد زبان
 */
export function useCalendarDayBanner(
  apiUrl: string,
  languageCode = 'fa',
  options: Omit<CalendarApiRequestOptions, 'signal'> = {}
): UseCalendarDayBannerResult {
  const [data, setData] = useState<CalendarDayBannerData | null>(null);
  const [bannerText, setBannerText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const utcIso =
    options.utcDate instanceof Date
      ? options.utcDate.toISOString()
      : options.utcDate;

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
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
      options.countryNameId,
      utcIso,
      options.nativeDigits,
      options.includeHolidayTag,
      options.fetcher,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const refresh = useCallback(() => load(), [load]);

  return { bannerText, data, loading, error, refresh };
}
