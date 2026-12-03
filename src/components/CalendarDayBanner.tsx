import React from 'react';
import { type CalendarApiRequestOptions } from '../dateTime/calendarApi';
import { useCalendarDayBanner } from '../hooks/useCalendarDayBanner';
import { findLanguage } from '../languages/supportedLanguages';

export interface CalendarDayBannerProps extends Omit<CalendarApiRequestOptions, 'signal'> {
  /** آدرس سرویس API_Calendar (مثلاً http://localhost:8098 یا آدرس Gateway) */
  apiUrl: string;
  /** کد زبان دوحرفی (پیش‌فرض: fa) */
  languageCode?: string;
  /** نمایش جداگانه مناسبت کشوری و جهانی زیر خط اصلی */
  showScopeBadges?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * کامپوننت آماده نمایش بنر تقویم روز با مناسبت (بدون وابستگی اجباری به کتابخانه UI)
 */
export function CalendarDayBanner({
  apiUrl,
  languageCode = 'fa',
  showScopeBadges = false,
  className,
  style,
  ...options
}: CalendarDayBannerProps) {
  const { bannerText, data, loading } = useCalendarDayBanner(apiUrl, languageCode, options);

  if (loading && !bannerText) {
    return null;
  }

  const isRtl = findLanguage(languageCode)?.isRtl ?? false;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={className}
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 12px',
        borderRadius: '8px',
        fontSize: '0.9rem',
        backgroundColor: data?.isHoliday ? 'rgba(211, 47, 47, 0.08)' : 'rgba(25, 118, 210, 0.06)',
        color: data?.isHoliday ? '#b71c1c' : 'inherit',
        ...style,
      }}
    >
      <span>{bannerText}</span>
      {showScopeBadges && data?.occasionScopeTitle ? (
        <span
          style={{
            fontSize: '0.75rem',
            padding: '2px 8px',
            borderRadius: '999px',
            backgroundColor: 'rgba(0,0,0,0.06)',
          }}
        >
          {data.occasionScopeTitle}
        </span>
      ) : null}
    </div>
  );
}
