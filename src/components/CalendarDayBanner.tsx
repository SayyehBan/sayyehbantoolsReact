import React from 'react';
import { type CalendarApiRequestOptions } from '../dateTime/calendarApi';
import { useCalendarDayBanner } from '../hooks/useCalendarDayBanner';
import { findLanguage } from '../languages/supportedLanguages';
import { CalendarOccasionEffects } from './CalendarOccasionEffects';

export interface CalendarDayBannerProps extends Omit<CalendarApiRequestOptions, 'signal'> {
  /** آدرس سرویس API_Calendar (مثلاً http://localhost:8098 یا آدرس Gateway) */
  apiUrl: string;
  /** کد زبان دوحرفی (پیش‌فرض: fa) */
  languageCode?: string;
  /** نمایش جداگانه مناسبت کشوری و جهانی زیر خط اصلی */
  showScopeBadges?: boolean;
  /** نمایش جلوه‌های مناسبتی (آتش‌بازی برای جشن / روبان مشکی برای عزاداری) */
  showOccasionEffects?: boolean;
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
  showOccasionEffects = true,
  className,
  style,
  ...options
}: CalendarDayBannerProps) {
  const { bannerText, data, loading } = useCalendarDayBanner(apiUrl, languageCode, options);

  if (loading && !bannerText) {
    return null;
  }

  const isRtl = findLanguage(languageCode)?.isRtl ?? false;
  const mood = data?.occasionMood ?? 0;

  const badgeBg =
    mood === 1
      ? 'rgba(16, 185, 129, 0.12)'
      : mood === 2
        ? 'rgba(30, 30, 36, 0.18)'
        : data?.isHoliday
          ? 'rgba(211, 47, 47, 0.08)'
          : 'rgba(25, 118, 210, 0.06)';

  const badgeColor =
    mood === 1
      ? '#10b981'
      : mood === 2
        ? '#9ca3af'
        : data?.isHoliday
          ? '#b71c1c'
          : 'inherit';

  return (
    <>
      <CalendarOccasionEffects
        occasionMood={mood}
        enabled={showOccasionEffects}
        dir={isRtl ? 'rtl' : 'ltr'}
        title={data?.occasionMoodTitle || undefined}
      />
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
          backgroundColor: badgeBg,
          color: badgeColor,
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
        {data?.occasionMoodTitle && mood !== 0 ? (
          <span
            style={{
              fontSize: '0.75rem',
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: mood === 1 ? 'rgba(16, 185, 129, 0.16)' : 'rgba(0, 0, 0, 0.22)',
            }}
          >
            {data.occasionMoodTitle}
          </span>
        ) : null}
      </div>
    </>
  );
}
