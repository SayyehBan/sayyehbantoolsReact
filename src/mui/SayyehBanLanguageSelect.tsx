import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Chip, Stack, SxProps, Theme, Typography } from '@mui/material';
import {
  fetchLanguagesWithCountries,
  LanguageWithCountryItem,
  resolveLanguageApiBaseUrl,
} from '../languages/countryApi';
import { SUPPORTED_LANGUAGES_FALLBACK } from '../languages/supportedLanguages';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { LanguageFlag } from './LanguageFlag';
import { useMuiTranslator } from './muiI18n';
import { SayyehBanDropdownBase } from './SayyehBanDropdownBase';
import { LanguageRecord } from './useLanguages';

export interface SayyehBanLanguageOption {
  languageID?: number;
  languageCode: string;
  languageCodeRegion?: string | null;
  localizedLanguageNames: string;
  languageName: string;
  textDirection: 'rtl' | 'ltr';
  countryCode?: string | null;
  countryName?: string | null;
  phoneCode?: string | null;
  defaultTimeZoneId?: string | null;
  defaultCalendarType?: string | null;
}

export interface SayyehBanLanguageSelectProps {
  variant?: 'pill' | 'field';
  value?: string | null;
  onChange?: (languageCode: string, selected: SayyehBanLanguageOption | null) => void;
  languages?: readonly (LanguageRecord | LanguageWithCountryItem)[];
  localizedLanguages?: readonly LanguageRecord[];
  extraLocalizedLanguages?: readonly LanguageRecord[];
  apiBaseUrl?: string;
  gatewayUrl?: string;
  languagePrefix?: string;
  uiLanguageCode?: string;
  iranFlagSrc?: string;
  updateI18n?: boolean;
  showDirectionBadge?: boolean;
  showCountryHint?: boolean;
  searchable?: boolean;
  compact?: boolean;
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
 * Reusable 99-language selector backed by API_Language (Languages_GetWithCountries / LanguagesCodeGetAll),
 * with CountryFlag/LanguageFlag, native + localized names, code badge, and optional RTL/LTR & country info.
 */
export const SayyehBanLanguageSelect: React.FC<SayyehBanLanguageSelectProps> = ({
  variant = 'pill',
  value,
  onChange,
  languages,
  localizedLanguages = [],
  extraLocalizedLanguages = [],
  apiBaseUrl,
  gatewayUrl,
  languagePrefix = 'language',
  uiLanguageCode,
  iranFlagSrc,
  updateI18n = false,
  showDirectionBadge = false,
  showCountryHint = false,
  searchable = true,
  compact = false,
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
  const activeUiLang = normalizeLanguageCode(uiLanguageCode || i18n.language || 'fa');
  const { mt } = useMuiTranslator(activeUiLang, 'rtl');
  const [fetched, setFetched] = useState<LanguageWithCountryItem[]>([]);
  const [fetching, setFetching] = useState(false);

  const resolvedApiBase = useMemo(
    () => resolveLanguageApiBaseUrl(apiBaseUrl, gatewayUrl, languagePrefix),
    [apiBaseUrl, gatewayUrl, languagePrefix]
  );

  useEffect(() => {
    if (languages && languages.length > 0) return;
    if (!resolvedApiBase) return;

    let cancelled = false;
    setFetching(true);
    fetchLanguagesWithCountries(resolvedApiBase, { languageCode: activeUiLang })
      .then((rows) => {
        if (!cancelled && Array.isArray(rows) && rows.length > 0) {
          setFetched(rows);
        }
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
  }, [languages, resolvedApiBase, activeUiLang]);

  const localizedMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const item of [...localizedLanguages, ...extraLocalizedLanguages]) {
      const code = normalizeLanguageCode(item?.languageCode, '');
      if (!code) continue;
      const arr = map.get(code) ?? [];
      if (item.languageName) arr.push(item.languageName);
      if (item.localizedLanguageNames) arr.push(item.localizedLanguageNames);
      map.set(code, arr);
    }
    return map;
  }, [localizedLanguages, extraLocalizedLanguages]);

  const options = useMemo<SayyehBanLanguageOption[]>(() => {
    const source: readonly any[] =
      languages && languages.length > 0
        ? languages
        : fetched.length > 0
          ? fetched
          : SUPPORTED_LANGUAGES_FALLBACK;

    const seen = new Set<string>();
    const out: SayyehBanLanguageOption[] = [];
    for (const raw of source) {
      const code = normalizeLanguageCode(raw?.languageCode, '');
      if (!code || seen.has(code)) continue;
      seen.add(code);
      const locMatch = localizedLanguages.find(
        (l) => normalizeLanguageCode(l.languageCode, '') === code
      );
      const dir: 'rtl' | 'ltr' =
        String(raw?.textDirection || locMatch?.textDirection || 'ltr').toLowerCase() === 'rtl'
          ? 'rtl'
          : 'ltr';
      const nativeName =
        raw?.localizedLanguageNames || locMatch?.localizedLanguageNames || code.toUpperCase();
      const locName = raw?.languageName || locMatch?.languageName || nativeName;

      out.push({
        languageID: raw?.languageID,
        languageCode: code,
        languageCodeRegion: raw?.languageCodeRegion || locMatch?.languageCodeRegion || null,
        localizedLanguageNames: nativeName,
        languageName: locName,
        textDirection: dir,
        countryCode: raw?.countryCode || null,
        countryName: raw?.countryName || null,
        phoneCode: raw?.phoneCode || null,
        defaultTimeZoneId: raw?.defaultTimeZoneId || null,
        defaultCalendarType: raw?.defaultCalendarType || null,
      });
    }
    return out;
  }, [languages, fetched, localizedLanguages]);

  const effectiveValue = value !== undefined ? value : activeUiLang;

  const handleChange = useCallback(
    (val: string | number | '', selected: SayyehBanLanguageOption | null) => {
      const code = normalizeLanguageCode(String(val || ''), '');
      if (updateI18n && code) {
        const dir: 'rtl' | 'ltr' = selected?.textDirection || 'ltr';
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('i18nextLng', code);
          window.localStorage.setItem('direction', dir);
        }
        if (typeof document !== 'undefined') {
          document.documentElement.dir = dir;
          document.documentElement.lang = code;
        }
        void i18n.changeLanguage(code);
      }
      onChange?.(code, selected);
    },
    [updateI18n, i18n, onChange]
  );

  const handleRemoteSearch = useMemo(() => {
    if (!resolvedApiBase) return undefined;
    return async (query: string): Promise<readonly SayyehBanLanguageOption[]> => {
      const rows = await fetchLanguagesWithCountries(resolvedApiBase, {
        languageCode: activeUiLang,
        search: query,
      });
      return rows.map((r) => ({
        languageID: r.languageID,
        languageCode: normalizeLanguageCode(r.languageCode, r.languageCode),
        languageCodeRegion: r.languageCodeRegion,
        localizedLanguageNames: r.localizedLanguageNames || r.languageCode,
        languageName: r.languageName || r.localizedLanguageNames || r.languageCode,
        textDirection: String(r.textDirection).toLowerCase() === 'rtl' ? 'rtl' : 'ltr',
        countryCode: r.countryCode,
        countryName: r.countryName,
        phoneCode: r.phoneCode,
        defaultTimeZoneId: r.defaultTimeZoneId,
        defaultCalendarType: r.defaultCalendarType,
      }));
    };
  }, [resolvedApiBase, activeUiLang]);

  return (
    <SayyehBanDropdownBase<SayyehBanLanguageOption>
      variant={variant}
      options={options}
      value={effectiveValue || ''}
      onChange={handleChange}
      onRemoteSearch={handleRemoteSearch}
      getOptionValue={(o) => o.languageCode}
      getOptionLabel={(o) => o.localizedLanguageNames || o.languageName || o.languageCode}
      getOptionSearchText={(o) => {
        const extra = localizedMap.get(o.languageCode) ?? [];
        return [
          o.languageCode,
          o.languageCodeRegion,
          o.localizedLanguageNames,
          o.languageName,
          o.countryName,
          o.countryCode,
          ...extra,
        ]
          .filter(Boolean)
          .join(' ');
      }}
      renderValueIcon={(o) => (
        <LanguageFlag
          languageCode={o.languageCode}
          regionCode={o.languageCodeRegion}
          countryCode={o.countryCode}
          iranFlagSrc={iranFlagSrc}
          width={24}
          height={17}
        />
      )}
      renderTriggerValue={(o) =>
        o ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <LanguageFlag
              languageCode={o.languageCode}
              regionCode={o.languageCodeRegion}
              countryCode={o.countryCode}
              iranFlagSrc={iranFlagSrc}
              width={compact ? 22 : 26}
              height={compact ? 16 : 18}
            />
            <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
              {o.localizedLanguageNames}
            </Typography>
          </Stack>
        ) : null
      }
      renderOptionRow={(o) => (
        <Stack
          direction="row"
          spacing={1.25}
          sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
            <LanguageFlag
              languageCode={o.languageCode}
              regionCode={o.languageCodeRegion}
              countryCode={o.countryCode}
              iranFlagSrc={iranFlagSrc}
              width={26}
              height={18}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="body2"
                sx={{ fontWeight: 700 }}
                noWrap
                dir={o.textDirection}
              >
                {o.localizedLanguageNames}
              </Typography>
              {(o.languageName && o.languageName !== o.localizedLanguageNames) ||
              (showCountryHint && o.countryName) ? (
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                  {[
                    o.languageName !== o.localizedLanguageNames ? o.languageName : null,
                    showCountryHint && o.countryName ? o.countryName : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
              ) : null}
            </Box>
          </Stack>

          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
            {showDirectionBadge && (
              <Chip
                size="small"
                variant="outlined"
                label={o.textDirection.toUpperCase()}
                sx={{ height: 20, fontSize: '0.68rem' }}
              />
            )}
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 700, fontFamily: 'monospace' }}
            >
              {o.languageCode.toUpperCase()}
            </Typography>
          </Stack>
        </Stack>
      )}
      label={label ?? mt('common_language', 'کد زبان', 'Language')}
      placeholder={placeholder}
      searchPlaceholder={
        searchPlaceholder ??
        mt('sb_lang_search_placeholder', 'جستجوی زبان...', 'Search language...')
      }
      searchable={searchable}
      compact={compact}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
      required={required}
      error={error}
      helperText={helperText}
      loading={externalLoading || fetching}
      languageCode={activeUiLang}
      menuMinWidth={380}
      menuMaxHeight={380}
      sx={sx}
    />
  );
};
