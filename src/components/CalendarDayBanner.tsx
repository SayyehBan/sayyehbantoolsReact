import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  type CalendarApiRequestOptions,
  type CalendarOccasionItem,
  fetchCalendarDayInfo,
} from '../dateTime/calendarApi';
import { useCalendarDayBanner } from '../hooks/useCalendarDayBanner';
import { findLanguage } from '../languages/supportedLanguages';
import { useMuiTranslator } from '../mui/muiI18n';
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
  /** نمایش باکس توضیحات مناسبت هنگام هاور یا کلیک روی بنر (پیش‌فرض: فعال) */
  showOccasionDetails?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const BLOCKED_TAGS =
  'script, style, iframe, object, embed, form, input, button, textarea, select, link, meta, base';
const UNSAFE_URL_PATTERN = /^(?:javascript|vbscript|data:text\/html):/i;

const DETAILS_CACHE_TTL_MS = 15_000;
const detailsCache = new Map<string, { expiresAt: number; promise: Promise<CalendarOccasionItem[]> }>();

function hasOccasionDetailContent(raw?: string | null): boolean {
  if (!raw) return false;
  const text = String(raw);
  if (/<img\b/i.test(text)) return true;
  return (
    text
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim().length > 0
  );
}

function hasHtmlBlockTags(raw?: string | null): boolean {
  return /<(?:p|br|div|ul|ol|li|h[1-6]|table)\b/i.test(String(raw || ''));
}

function sanitizeOccasionHtml(rawHtml?: string | null): string {
  const input = String(rawHtml ?? '');
  if (!input.trim()) return '';

  if (typeof DOMParser === 'undefined') {
    return input
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  const doc = new DOMParser().parseFromString(input, 'text/html');
  doc.querySelectorAll(BLOCKED_TAGS).forEach((el) => el.remove());

  doc.body.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction') {
        el.removeAttribute(attr.name);
        continue;
      }

      if (name === 'href' || name === 'src' || name === 'xlink:href') {
        const normalized = Array.from(attr.value)
          .filter((ch) => ch.charCodeAt(0) > 32)
          .join('');
        if (UNSAFE_URL_PATTERN.test(normalized)) {
          el.removeAttribute(attr.name);
        }
      }
    }

    if (el.tagName === 'A' && el.getAttribute('target') === '_blank') {
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return doc.body.innerHTML;
}

function detectIsDarkSurface(el: HTMLElement | null): boolean {
  if (typeof window === 'undefined') return true;
  let node: HTMLElement | null = el;
  while (node) {
    const bg = window.getComputedStyle(node).backgroundColor;
    const match = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
    if (match) {
      const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
      if (alpha > 0.25) {
        const r = Number(match[1]);
        const g = Number(match[2]);
        const b = Number(match[3]);
        return 0.299 * r + 0.587 * g + 0.114 * b < 140;
      }
    }
    node = node.parentElement;
  }
  return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

interface PopoverCoords {
  top: number;
  left: number;
  maxWidth: number;
  placeAbove: boolean;
}

const BANNER_STYLE_ID = 'sb-calendar-day-banner-styles';

function ensureBannerStyles() {
  if (typeof document === 'undefined' || document.getElementById(BANNER_STYLE_ID)) return;
  const styleEl = document.createElement('style');
  styleEl.id = BANNER_STYLE_ID;
  styleEl.textContent = `
    @keyframes sbOccInfoPulse {
      0%, 100% { opacity: 0.72; transform: scale(1); }
      50% { opacity: 1; transform: scale(1.14); }
    }
    @keyframes sbOccPopoverInDown {
      0% { opacity: 0; transform: translateY(-10px) scale(0.96); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes sbOccPopoverInUp {
      0% { opacity: 0; transform: translateY(10px) scale(0.96); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes sbOccAccentShimmer {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    .sb-cdb-rich img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      margin: 8px 0;
      display: inline-block;
    }
    .sb-cdb-rich p { margin: 0 0 8px 0; }
    .sb-cdb-rich p:last-of-type { margin-bottom: 0; }
    .sb-cdb-rich ul, .sb-cdb-rich ol { margin: 6px 0; padding-inline-start: 20px; }
    .sb-cdb-rich a { color: #38bdf8; text-decoration: underline; }
    .sb-cdb-trigger:focus-visible {
      outline: 2px solid #60a5fa;
      outline-offset: 2px;
    }
    .sb-cdb-close-btn:hover {
      background-color: rgba(148, 163, 184, 0.22) !important;
      transform: scale(1.06);
    }
    .sb-cdb-close-btn:focus-visible {
      outline: 2px solid #60a5fa;
      outline-offset: 1px;
    }
    @media (prefers-reduced-motion: reduce) {
      .sb-cdb-pulse, .sb-cdb-popover, .sb-cdb-accent {
        animation: none !important;
        transition: none !important;
      }
    }
  `;
  document.head.appendChild(styleEl);
}

/**
 * کامپوننت آماده نمایش بنر تقویم روز با مناسبت (بدون وابستگی اجباری به کتابخانه UI)
 * در صورت وجود توضیحات برای مناسبت، با هاور یا کلیک روی بنر یک کارت شیشه‌ای انیمیشن‌دار
 * باز می‌شود و کاربر می‌تواند توضیحات را ببندد در حالی‌که بنر مناسبت باقی می‌ماند.
 */
export function CalendarDayBanner({
  apiUrl,
  languageCode = 'fa',
  showScopeBadges = false,
  showOccasionEffects = true,
  showOccasionDetails = true,
  className,
  style,
  ...options
}: CalendarDayBannerProps) {
  const { bannerText, data, loading } = useCalendarDayBanner(apiUrl, languageCode, options);
  const isRtl = findLanguage(languageCode)?.isRtl ?? false;
  const dir: 'rtl' | 'ltr' = isRtl ? 'rtl' : 'ltr';
  const { mt } = useMuiTranslator(languageCode, dir);

  const popoverId = useId();
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const suppressedUntilLeaveRef = useRef(false);

  const [fetchedOccasions, setFetchedOccasions] = useState<CalendarOccasionItem[]>([]);
  const [hovered, setHovered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const utcKey =
    options.utcDate instanceof Date
      ? options.utcDate.toISOString()
      : options.utcDate || '';
  const hasOccasionSummary = Boolean(
    data?.nationalOccasion || data?.globalOccasion || data?.isCeremonialHoliday
  );
  const resolvedCountryId = options.countryNameId ?? data?.countryNameId;

  useEffect(() => {
    ensureBannerStyles();
  }, []);

  useEffect(() => {
    if (!showOccasionDetails || !data) {
      setFetchedOccasions([]);
      return;
    }
    if (Array.isArray(data.occasions) && data.occasions.length > 0) {
      setFetchedOccasions(data.occasions);
      return;
    }
    if (!hasOccasionSummary || !apiUrl) {
      setFetchedOccasions([]);
      return;
    }

    const cacheKey = `${apiUrl.trim().replace(/\/+$/, '')}|${languageCode}|${resolvedCountryId ?? ''}|${utcKey || data.formattedDate}|${data.bannerText}`;
    const now = Date.now();
    const cached = detailsCache.get(cacheKey);
    let pending: Promise<CalendarOccasionItem[]>;
    if (cached && cached.expiresAt > now) {
      pending = cached.promise;
    } else {
      pending = fetchCalendarDayInfo(apiUrl, languageCode, {
        countryNameId: resolvedCountryId,
        utcDate: options.utcDate,
        fetcher: options.fetcher,
      })
        .then((info) => (Array.isArray(info?.occasions) ? info.occasions : []))
        .catch(() => {
          detailsCache.delete(cacheKey);
          return [];
        });
      detailsCache.set(cacheKey, { expiresAt: now + DETAILS_CACHE_TTL_MS, promise: pending });
    }

    let cancelled = false;
    pending.then((list) => {
      if (!cancelled) {
        setFetchedOccasions(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    apiUrl,
    data,
    hasOccasionSummary,
    languageCode,
    options.fetcher,
    options.utcDate,
    resolvedCountryId,
    showOccasionDetails,
    utcKey,
  ]);

  const detailedOccasions = useMemo(() => {
    if (!showOccasionDetails) return [];
    const source =
      Array.isArray(data?.occasions) && data.occasions.length > 0
        ? data.occasions
        : fetchedOccasions;
    return source.filter((item) => hasOccasionDetailContent(item?.occasionDetails));
  }, [data?.occasions, fetchedOccasions, showOccasionDetails]);

  const hasDetails = detailedOccasions.length > 0;

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updatePopoverPosition = useCallback(() => {
    if (typeof window === 'undefined' || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const maxWidth = Math.min(430, vw - margin * 2);
    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const placeAbove = spaceBelow < 210 && spaceAbove > spaceBelow;

    let left = isRtl ? rect.right - maxWidth : rect.left;
    if (isRtl && rect.left < margin) {
      left = rect.left;
    }
    left = Math.max(margin, Math.min(left, vw - maxWidth - margin));

    const top = placeAbove ? rect.top - 10 : rect.bottom + 10;
    setCoords({ top, left, maxWidth, placeAbove });
    setIsDark(detectIsDarkSurface(triggerRef.current));
  }, [isRtl]);

  const openPopover = useCallback(
    (pin = false) => {
      if (!hasDetails) return;
      clearTimers();
      updatePopoverPosition();
      setIsOpen(true);
      if (pin) setIsPinned(true);
    },
    [clearTimers, hasDetails, updatePopoverPosition]
  );

  const closePopover = useCallback(
    (suppressHoverReopen = false) => {
      clearTimers();
      setIsOpen(false);
      setIsPinned(false);
      if (suppressHoverReopen) {
        suppressedUntilLeaveRef.current = true;
      }
    },
    [clearTimers]
  );

  useEffect(() => {
    if (!hasDetails && isOpen) {
      closePopover(false);
    }
  }, [closePopover, hasDetails, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    updatePopoverPosition();

    const handleReposition = () => updatePopoverPosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePopover(true);
      }
    };
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      closePopover(false);
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [closePopover, isOpen, updatePopoverPosition]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  if (loading && !bannerText) {
    return null;
  }

  const rawMood = data?.occasionMood ?? 0;
  const hasCelebration = Boolean(data?.hasCelebration || rawMood === 1 || rawMood === 3);
  const hasMourning = Boolean(data?.hasMourning || rawMood === 2 || rawMood === 3);
  const mood: 0 | 1 | 2 | 3 =
    hasCelebration && hasMourning ? 3 : hasCelebration ? 1 : hasMourning ? 2 : 0;

  const celebrationTitle = mt('occ_mood_celebration', 'جشن', 'Celebration');
  const mourningTitle = mt('occ_mood_mourning', 'عزاداری', 'Mourning');
  const resolvedMoodTitle =
    mood === 3
      ? `${celebrationTitle} + ${mourningTitle}`
      : mood === 1
        ? celebrationTitle
        : mood === 2
          ? mourningTitle
          : data?.occasionMoodTitle || '';
  const closeLabel = mt('sb_common_close', 'بستن', 'Close');

  const badgeBg =
    mood === 3
      ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.14) 0%, rgba(30, 30, 36, 0.22) 100%)'
      : mood === 1
        ? 'rgba(16, 185, 129, 0.12)'
        : mood === 2
          ? 'rgba(30, 30, 36, 0.18)'
          : data?.isHoliday
            ? 'rgba(211, 47, 47, 0.08)'
            : 'rgba(25, 118, 210, 0.06)';

  const badgeColor =
    mood === 3
      ? '#34d399'
      : mood === 1
        ? '#10b981'
        : mood === 2
          ? '#9ca3af'
          : data?.isHoliday
            ? '#b71c1c'
            : 'inherit';

  const accentColor =
    mood === 3
      ? '#10b981'
      : mood === 1
        ? '#10b981'
        : mood === 2
          ? '#94a3b8'
          : data?.isHoliday
            ? '#ef4444'
            : '#38bdf8';

  const accentGradient =
    mood === 3
      ? 'linear-gradient(90deg, #10b981, #fbbf24, #334155, #94a3b8, #10b981)'
      : mood === 1
        ? 'linear-gradient(90deg, #10b981, #34d399, #fbbf24, #10b981)'
        : mood === 2
          ? 'linear-gradient(90deg, #334155, #94a3b8, #475569, #334155)'
          : data?.isHoliday
            ? 'linear-gradient(90deg, #ef4444, #f97316, #fb7185, #ef4444)'
            : 'linear-gradient(90deg, #3b82f6, #38bdf8, #818cf8, #3b82f6)';

  const handleMouseEnterTrigger = () => {
    setHovered(true);
    if (!hasDetails || suppressedUntilLeaveRef.current) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (!isOpen) {
      openTimerRef.current = window.setTimeout(() => {
        openPopover(false);
      }, 140);
    }
  };

  const handleMouseLeaveTrigger = () => {
    setHovered(false);
    suppressedUntilLeaveRef.current = false;
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (isPinned) return;
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 220);
  };

  const handleMouseEnterPopover = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleMouseLeavePopover = () => {
    if (isPinned) return;
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 200);
  };

  const handleClickTrigger = () => {
    if (!hasDetails) return;
    suppressedUntilLeaveRef.current = false;
    if (isOpen && isPinned) {
      closePopover(true);
    } else {
      openPopover(true);
    }
  };

  const handleKeyDownTrigger = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasDetails) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClickTrigger();
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      closePopover(true);
    }
  };

  const isHighlighted = hasDetails && (hovered || isOpen);

  return (
    <>
      <CalendarOccasionEffects
        occasionMood={mood}
        hasCelebration={hasCelebration}
        hasMourning={hasMourning}
        enabled={showOccasionEffects}
        dir={dir}
        title={resolvedMoodTitle || undefined}
      />
      <div
        ref={triggerRef}
        dir={dir}
        className={className ? `sb-cdb-trigger ${className}` : 'sb-cdb-trigger'}
        role={hasDetails ? 'button' : undefined}
        tabIndex={hasDetails ? 0 : undefined}
        aria-expanded={hasDetails ? isOpen : undefined}
        aria-controls={hasDetails && isOpen ? popoverId : undefined}
        aria-haspopup={hasDetails ? 'dialog' : undefined}
        onMouseEnter={handleMouseEnterTrigger}
        onMouseLeave={handleMouseLeaveTrigger}
        onClick={handleClickTrigger}
        onKeyDown={handleKeyDownTrigger}
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          borderRadius: '10px',
          fontSize: '0.9rem',
          background: badgeBg,
          color: badgeColor,
          border: `1px solid ${isHighlighted ? accentColor : 'transparent'}`,
          boxShadow: isHighlighted
            ? `0 6px 20px -6px ${accentColor}66, 0 0 0 1px ${accentColor}22`
            : 'none',
          transform: isHighlighted ? 'translateY(-1px)' : 'translateY(0)',
          transition:
            'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, border-color 0.22s ease',
          cursor: hasDetails ? 'pointer' : 'default',
          userSelect: hasDetails ? 'none' : undefined,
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
              backgroundColor: 'rgba(0,0,0,0.08)',
              flexShrink: 0,
            }}
          >
            {data.occasionScopeTitle}
          </span>
        ) : null}
        {hasCelebration ? (
          <span
            style={{
              fontSize: '0.75rem',
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: 'rgba(16, 185, 129, 0.16)',
              color: '#10b981',
              flexShrink: 0,
            }}
          >
            {celebrationTitle}
          </span>
        ) : null}
        {hasMourning ? (
          <span
            style={{
              fontSize: '0.75rem',
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: 'rgba(15, 23, 42, 0.36)',
              color: '#cbd5e1',
              border: '1px solid rgba(148, 163, 184, 0.28)',
              flexShrink: 0,
            }}
          >
            {mourningTitle}
          </span>
        ) : null}
        {hasDetails ? (
          <span
            className="sb-cdb-pulse"
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 18,
              height: 18,
              borderRadius: '999px',
              backgroundColor: `${accentColor}24`,
              color: accentColor,
              flexShrink: 0,
              animation: isOpen ? 'none' : 'sbOccInfoPulse 2.6s ease-in-out infinite',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="11" x2="12" y2="16" />
              <circle cx="12" cy="7.5" r="0.6" fill="currentColor" stroke="none" />
            </svg>
          </span>
        ) : null}
      </div>

      {isOpen &&
        hasDetails &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            role="dialog"
            aria-label={bannerText}
            dir={dir}
            className="sb-cdb-popover"
            onMouseEnter={handleMouseEnterPopover}
            onMouseLeave={handleMouseLeavePopover}
            style={{
              position: 'fixed',
              top: coords.placeAbove ? undefined : coords.top,
              bottom: coords.placeAbove ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              width: coords.maxWidth,
              maxHeight: 'min(62vh, 460px)',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 14,
              overflow: 'hidden',
              zIndex: 1450,
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)',
              color: isDark ? '#f1f5f9' : '#0f172a',
              border: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(15, 23, 42, 0.12)'}`,
              boxShadow: isDark
                ? `0 22px 50px -12px rgba(0, 0, 0, 0.72), 0 0 0 1px ${accentColor}28`
                : `0 22px 50px -12px rgba(15, 23, 42, 0.24), 0 0 0 1px ${accentColor}22`,
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              animation: `${coords.placeAbove ? 'sbOccPopoverInUp' : 'sbOccPopoverInDown'} 240ms cubic-bezier(0.16, 1, 0.3, 1) forwards`,
              fontFamily: 'inherit',
            }}
          >
            {/* Top shimmering accent strip */}
            <div
              className="sb-cdb-accent"
              style={{
                height: 3,
                width: '100%',
                flexShrink: 0,
                backgroundImage: accentGradient,
                backgroundSize: '200% 100%',
                animation: 'sbOccAccentShimmer 5s ease infinite',
              }}
            />

            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 12,
                padding: '12px 14px 10px',
                borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)'}`,
                flexShrink: 0,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: isDark ? '#94a3b8' : '#64748b',
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 6,
                  }}
                >
                  <span>
                    {options.nativeDigits
                      ? data?.formattedDateNativeDigits
                      : data?.formattedDate}
                  </span>
                  {resolvedMoodTitle && mood !== 0 ? (
                    <span
                      style={{
                        fontSize: '0.7rem',
                        padding: '1px 7px',
                        borderRadius: '999px',
                        backgroundColor: `${accentColor}22`,
                        color: accentColor,
                        fontWeight: 700,
                      }}
                    >
                      {resolvedMoodTitle}
                    </span>
                  ) : null}
                </div>
                <div
                  style={{
                    fontSize: '0.92rem',
                    fontWeight: 800,
                    lineHeight: 1.45,
                    wordBreak: 'break-word',
                  }}
                >
                  {detailedOccasions[0]?.nationalOccasion ||
                    detailedOccasions[0]?.globalOccasion ||
                    data?.nationalOccasion ||
                    data?.globalOccasion}
                </div>
              </div>

              <button
                type="button"
                className="sb-cdb-close-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  closePopover(true);
                }}
                aria-label={closeLabel}
                title={closeLabel}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: isDark
                    ? 'rgba(148, 163, 184, 0.12)'
                    : 'rgba(15, 23, 42, 0.06)',
                  color: isDark ? '#e2e8f0' : '#334155',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'background-color 0.15s ease, transform 0.15s ease',
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Scrollable body with full sanitized description(s) */}
            <div
              style={{
                padding: '12px 14px 14px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              {detailedOccasions.map((occ, idx) => {
                const title = occ.nationalOccasion || occ.globalOccasion;
                const secondary =
                  occ.nationalOccasion && occ.globalOccasion ? occ.globalOccasion : null;
                const isHtml = hasHtmlBlockTags(occ.occasionDetails);
                return (
                  <div
                    key={occ.occasionId || idx}
                    style={{
                      paddingTop: idx > 0 ? 12 : 0,
                      borderTop:
                        idx > 0
                          ? `1px solid ${isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)'}`
                          : 'none',
                    }}
                  >
                    {detailedOccasions.length > 1 && title ? (
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.86rem',
                          marginBottom: 4,
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 6,
                        }}
                      >
                        <span>{title}</span>
                        {occ.occasionScopeTitle ? (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              padding: '1px 6px',
                              borderRadius: '999px',
                              backgroundColor: isDark
                                ? 'rgba(148, 163, 184, 0.18)'
                                : 'rgba(15, 23, 42, 0.08)',
                              color: isDark ? '#cbd5e1' : '#475569',
                              fontWeight: 600,
                            }}
                          >
                            {occ.occasionScopeTitle}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                    {secondary ? (
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: isDark ? '#94a3b8' : '#64748b',
                          marginBottom: 6,
                        }}
                      >
                        {secondary}
                      </div>
                    ) : null}
                    <div
                      className="sb-cdb-rich"
                      style={{
                        fontSize: '0.84rem',
                        lineHeight: 1.85,
                        color: isDark ? '#e2e8f0' : '#1e293b',
                        whiteSpace: isHtml ? 'normal' : 'pre-line',
                        wordBreak: 'break-word',
                      }}
                      dangerouslySetInnerHTML={{
                        __html: sanitizeOccasionHtml(occ.occasionDetails),
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
