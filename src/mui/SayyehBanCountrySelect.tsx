import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Chip, Stack, SxProps, Theme, Typography } from '@mui/material';
import {
  CountryInfoItem,
  fetchCountries,
  resolveLanguageApiBaseUrl,
  searchCountriesRemote,
} from '../languages/countryApi';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { CountryFlag } from './LanguageFlag';
import { useMuiTranslator } from './muiI18n';
import { SayyehBanDropdownBase } from './SayyehBanDropdownBase';

export interface SayyehBanCountrySelectProps {
  variant?: 'pill' | 'field';
  /** Selected value: `CountryNameId` (number) or ISO2 `CountryCode` (string), controlled by `valueKey`. */
  value?: number | string | null;
  valueKey?: 'countryNameId' | 'countryCode';
  onChange: (value: number | string | '', country: CountryInfoItem | null) => void;
  countries?: readonly CountryInfoItem[];
  apiBaseUrl?: string;
  gatewayUrl?: string;
  languagePrefix?: string;
  languageCode?: string;
  iranFlagSrc?: string;
  onlyActive?: boolean;
  showDirectionBadge?: boolean;
  showCalendarBadge?: boolean;
  showPhoneCode?: boolean;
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
 * Reusable searchable Country selector backed by LanguageDB (Countries + CountryNameTranslations + CountryLanguages).
 * Displays CountryFlag, localized/native country name, ISO code, language direction (RTL/LTR), and optional calendar/phone metadata.
 */
export const SayyehBanCountrySelect: React.FC<SayyehBanCountrySelectProps> = ({
  variant = 'field',
  value = '',
  valueKey = 'countryNameId',
  onChange,
  countries,
  apiBaseUrl,
  gatewayUrl,
  languagePrefix = 'language',
  languageCode,
  iranFlagSrc,
  onlyActive = true,
  showDirectionBadge = true,
  showCalendarBadge = false,
  showPhoneCode = false,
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
  const [fetched, setFetched] = useState<CountryInfoItem[]>([]);
  const [fetching, setFetching] = useState(false);

  const resolvedApiBase = useMemo(
    () => resolveLanguageApiBaseUrl(apiBaseUrl, gatewayUrl, languagePrefix),
    [apiBaseUrl, gatewayUrl, languagePrefix]
  );

  useEffect(() => {
    if (countries && countries.length > 0) return;
    if (!resolvedApiBase) return;

    let cancelled = false;
    setFetching(true);
    fetchCountries(resolvedApiBase, { languageCode: activeLang, onlyActive })
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) setFetched(rows);
      })
      .catch(() => {
        // ignore network errors
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [countries, resolvedApiBase, activeLang, onlyActive]);

  const options = useMemo<readonly CountryInfoItem[]>(
    () => (countries && countries.length > 0 ? countries : fetched),
    [countries, fetched]
  );

  const handleRemoteSearch = useMemo(() => {
    if (!resolvedApiBase) return undefined;
    return (query: string) =>
      searchCountriesRemote(resolvedApiBase, {
        languageCode: activeLang,
        search: query,
        maxResults: 50,
      });
  }, [resolvedApiBase, activeLang]);

  return (
    <SayyehBanDropdownBase<CountryInfoItem>
      variant={variant}
      options={options}
      value={value}
      onChange={(val, item) => {
        if (val === '' || !item) {
          onChange('', null);
          return;
        }
        onChange(
          valueKey === 'countryCode' ? item.countryCode : item.countryNameId,
          item
        );
      }}
      onRemoteSearch={handleRemoteSearch}
      getOptionValue={(c) => (valueKey === 'countryCode' ? c.countryCode : c.countryNameId)}
      getOptionLabel={(c) => c.countryName || c.nativeName || c.countryCode}
      getOptionSearchText={(c) =>
        [
          c.countryNameId,
          c.countryCode,
          c.isoAlpha3,
          c.countryName,
          c.nativeName,
          c.nationalityName,
          c.phoneCode,
          c.currencyCode,
          c.defaultCalendarType,
          c.defaultLanguageCode,
          c.defaultLanguageName,
        ]
          .filter(Boolean)
          .join(' ')
      }
      renderValueIcon={(c) => (
        <CountryFlag
          countryCode={c.countryCode}
          languageCode={c.defaultLanguageCode}
          iranFlagSrc={iranFlagSrc}
          width={22}
          height={16}
        />
      )}
      renderTriggerValue={(c) =>
        c ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0, overflow: 'hidden' }}>
            <CountryFlag
              countryCode={c.countryCode}
              languageCode={c.defaultLanguageCode}
              iranFlagSrc={iranFlagSrc}
              width={compact ? 22 : 26}
              height={compact ? 16 : 18}
            />
            <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 0 }} noWrap>
              {c.countryName || c.nativeName}
            </Typography>
            {showCalendarBadge && c.defaultCalendarType && (
              <Typography variant="caption" color="text.secondary" noWrap sx={{ flexShrink: 0 }}>
                ({c.defaultCalendarType})
              </Typography>
            )}
          </Stack>
        ) : null
      }
      renderOptionRow={(c) => {
        const dir: 'rtl' | 'ltr' =
          String(c.textDirection || '').toLowerCase() === 'rtl' ? 'rtl' : 'ltr';
        return (
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
              <CountryFlag
                countryCode={c.countryCode}
                languageCode={c.defaultLanguageCode}
                iranFlagSrc={iranFlagSrc}
                width={26}
                height={18}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                  {c.countryName}
                </Typography>
                {(c.nativeName && c.nativeName !== c.countryName) || c.nationalityName ? (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    noWrap
                    dir={dir}
                    sx={{ display: 'block' }}
                  >
                    {[
                      c.nativeName && c.nativeName !== c.countryName ? c.nativeName : null,
                      c.nationalityName || null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Typography>
                ) : null}
              </Box>
            </Stack>

            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
              {showPhoneCode && c.phoneCode && (
                <Typography variant="caption" dir="ltr" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                  {c.phoneCode}
                </Typography>
              )}
              {showCalendarBadge && c.defaultCalendarType && (
                <Chip
                  size="small"
                  variant="outlined"
                  label={c.defaultCalendarType}
                  sx={{ height: 20, fontSize: '0.68rem' }}
                />
              )}
              {showDirectionBadge && (
                <Chip
                  size="small"
                  variant="outlined"
                  label={dir.toUpperCase()}
                  sx={{ height: 20, fontSize: '0.68rem' }}
                />
              )}
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 700, fontFamily: 'monospace' }}
              >
                {c.countryCode}
              </Typography>
            </Stack>
          </Stack>
        );
      }}
      label={label ?? mt('sb_country_select_label', 'کشور', 'Country')}
      placeholder={placeholder}
      searchPlaceholder={
        searchPlaceholder ??
        mt('sb_country_search_placeholder', 'جستجوی کشور، کد ISO یا ملیت...', 'Search country, ISO code, or nationality...')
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
      menuMinWidth={420}
      menuMaxHeight={380}
      sx={sx}
    />
  );
};
