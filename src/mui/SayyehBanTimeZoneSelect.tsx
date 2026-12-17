import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Chip, Stack, SxProps, Theme, Typography } from '@mui/material';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import {
  CountryInfoItem,
  CountryTimeZoneItem,
  fetchCountryTimeZones,
  getTimeZoneUtcOffsetLabel,
  resolveLanguageApiBaseUrl,
} from '../languages/countryApi';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { CountryFlag } from './LanguageFlag';
import { useMuiTranslator } from './muiI18n';
import { SayyehBanDropdownBase } from './SayyehBanDropdownBase';

export interface SayyehBanTimeZoneSelectProps {
  variant?: 'pill' | 'field';
  value?: string | null;
  onChange: (timeZoneId: string, item: CountryTimeZoneItem | null) => void;
  timeZones?: readonly CountryTimeZoneItem[];
  countries?: readonly CountryInfoItem[];
  countryCode?: string;
  apiBaseUrl?: string;
  gatewayUrl?: string;
  languagePrefix?: string;
  languageCode?: string;
  iranFlagSrc?: string;
  searchable?: boolean;
  compact?: boolean;
  allowEmpty?: boolean;
  emptyLabel?: string;
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  loading?: boolean;
  sx?: SxProps<Theme>;
}

/**
 * Reusable searchable IANA TimeZone selector backed by LanguageDB (Countries_GetTimeZones).
 * Displays CountryFlag, IANA TimeZone ID (e.g. Asia/Tehran), Country Name, and live UTC offset badge.
 */
export const SayyehBanTimeZoneSelect: React.FC<SayyehBanTimeZoneSelectProps> = ({
  variant = 'field',
  value = '',
  onChange,
  timeZones,
  countries,
  countryCode,
  apiBaseUrl,
  gatewayUrl,
  languagePrefix = 'language',
  languageCode,
  iranFlagSrc,
  searchable = true,
  compact = false,
  allowEmpty = false,
  emptyLabel,
  label,
  placeholder,
  searchPlaceholder,
  size = 'small',
  fullWidth = true,
  disabled = false,
  required = false,
  error = false,
  helperText,
  loading: externalLoading = false,
  sx,
}) => {
  const { i18n } = useTranslation();
  const activeLang = normalizeLanguageCode(languageCode || i18n.language || 'fa');
  const { mt } = useMuiTranslator(activeLang, 'rtl');
  const [fetched, setFetched] = useState<CountryTimeZoneItem[]>([]);
  const [fetching, setFetching] = useState(false);

  const resolvedApiBase = useMemo(
    () => resolveLanguageApiBaseUrl(apiBaseUrl, gatewayUrl, languagePrefix),
    [apiBaseUrl, gatewayUrl, languagePrefix]
  );

  useEffect(() => {
    if (timeZones && timeZones.length > 0) return;
    if (countries && countries.length > 0) return;
    if (!resolvedApiBase) return;

    let cancelled = false;
    setFetching(true);
    fetchCountryTimeZones(resolvedApiBase, { languageCode: activeLang, countryCode })
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) setFetched(rows);
      })
      .catch(() => {
        // fallback handled below
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [timeZones, countries, resolvedApiBase, activeLang, countryCode]);

  const options = useMemo<CountryTimeZoneItem[]>(() => {
    if (timeZones && timeZones.length > 0) return [...timeZones];

    if (countries && countries.length > 0) {
      const list: CountryTimeZoneItem[] = [];
      for (const c of countries) {
        if (countryCode && c.countryCode.toUpperCase() !== countryCode.toUpperCase()) continue;
        const tzList =
          c.timeZones && c.timeZones.length > 0
            ? c.timeZones
            : c.defaultTimeZoneId
              ? [c.defaultTimeZoneId]
              : [];
        for (const tz of tzList) {
          list.push({
            countryNameId: c.countryNameId,
            countryCode: c.countryCode,
            countryName: c.countryName,
            nativeName: c.nativeName,
            timeZoneId: tz,
            isDefault: tz === c.defaultTimeZoneId,
            defaultCalendarType: c.defaultCalendarType,
            defaultLanguageCode: c.defaultLanguageCode,
            textDirection: c.textDirection,
          });
        }
      }
      return list;
    }

    if (fetched.length > 0) return fetched;

    // Fallback to browser Intl timeZones if neither API nor props are supplied
    try {
      const intl = (Intl as any).supportedValuesOf?.('timeZone') as string[] | undefined;
      if (Array.isArray(intl) && intl.length > 0) {
        return intl.map((tz) => ({
          countryNameId: tz === 'Asia/Tehran' ? 103 : 0,
          countryCode: tz === 'Asia/Tehran' ? 'IR' : '',
          countryName: tz === 'Asia/Tehran' ? (activeLang === 'fa' ? 'ایران' : 'Iran') : '',
          timeZoneId: tz,
        }));
      }
    } catch {
      // ignore
    }
    return [{ countryNameId: 103, countryCode: 'IR', countryName: 'Iran', timeZoneId: 'Asia/Tehran', isDefault: true }];
  }, [timeZones, countries, fetched, countryCode, activeLang]);

  const offsetCache = useMemo(() => {
    const m = new Map<string, string>();
    for (const o of options) {
      if (!m.has(o.timeZoneId)) {
        m.set(o.timeZoneId, getTimeZoneUtcOffsetLabel(o.timeZoneId));
      }
    }
    return m;
  }, [options]);

  const handleRemoteSearch = useMemo(() => {
    if (!resolvedApiBase) return undefined;
    return (query: string) =>
      fetchCountryTimeZones(resolvedApiBase, {
        languageCode: activeLang,
        search: query,
        countryCode,
      });
  }, [resolvedApiBase, activeLang, countryCode]);

  return (
    <SayyehBanDropdownBase<CountryTimeZoneItem>
      variant={variant}
      options={options}
      value={value || ''}
      onChange={(val, item) => onChange(String(val || ''), item)}
      onRemoteSearch={handleRemoteSearch}
      getOptionValue={(o) => o.timeZoneId}
      getOptionLabel={(o) =>
        o.countryName ? `${o.timeZoneId} (${o.countryName})` : o.timeZoneId
      }
      getOptionSearchText={(o) =>
        [
          o.timeZoneId,
          o.countryName,
          o.nativeName,
          o.countryCode,
          offsetCache.get(o.timeZoneId),
        ]
          .filter(Boolean)
          .join(' ')
      }
      renderValueIcon={(o) =>
        o.countryCode ? (
          <CountryFlag
            countryCode={o.countryCode}
            languageCode={o.defaultLanguageCode}
            iranFlagSrc={iranFlagSrc}
            width={22}
            height={16}
          />
        ) : (
          <ScheduleRoundedIcon fontSize="small" color="action" />
        )
      }
      renderTriggerValue={(o) =>
        o ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            {o.countryCode ? (
              <CountryFlag
                countryCode={o.countryCode}
                languageCode={o.defaultLanguageCode}
                iranFlagSrc={iranFlagSrc}
                width={compact ? 22 : 24}
                height={compact ? 16 : 17}
              />
            ) : (
              <ScheduleRoundedIcon fontSize="small" color="action" />
            )}
            <Typography variant="body2" sx={{ fontWeight: 700 }} dir="ltr" noWrap>
              {o.timeZoneId}
            </Typography>
          </Stack>
        ) : null
      }
      renderOptionRow={(o) => {
        const offset = offsetCache.get(o.timeZoneId) || 'UTC';
        return (
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
              {o.countryCode ? (
                <CountryFlag
                  countryCode={o.countryCode}
                  languageCode={o.defaultLanguageCode}
                  iranFlagSrc={iranFlagSrc}
                  width={26}
                  height={18}
                />
              ) : (
                <ScheduleRoundedIcon fontSize="small" color="action" />
              )}
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  dir="ltr"
                  noWrap
                  sx={{ fontFamily: 'monospace', fontWeight: 700 }}
                >
                  {o.timeZoneId}
                </Typography>
                {o.countryName && (
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                    {o.countryName}
                  </Typography>
                )}
              </Box>
            </Stack>

            <Chip
              size="small"
              variant="outlined"
              label={offset}
              sx={{ height: 22, fontSize: '0.7rem', fontFamily: 'monospace', direction: 'ltr', flexShrink: 0 }}
            />
          </Stack>
        );
      }}
      label={label ?? mt('sb_timezone_select_label', 'موقعیت زمانی (TimeZone)', 'Time Zone')}
      placeholder={placeholder}
      searchPlaceholder={
        searchPlaceholder ??
        mt('sb_timezone_search_placeholder', 'جستجوی منطقه زمانی یا نام کشور...', 'Search timezone or country...')
      }
      searchable={searchable}
      compact={compact}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
      required={required}
      error={error}
      helperText={helperText}
      loading={externalLoading || fetching}
      languageCode={activeLang}
      menuMinWidth={320}
      sx={sx}
    />
  );
};
