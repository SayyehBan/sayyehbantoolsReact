import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Chip, Stack, SxProps, Theme, Typography } from '@mui/material';
import {
  CountryInfoItem,
  CountryPhoneCodeItem,
  fetchCountryPhoneCodes,
  resolveLanguageApiBaseUrl,
} from '../languages/countryApi';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { CountryFlag } from './LanguageFlag';
import { useMuiTranslator } from './muiI18n';
import { SayyehBanDropdownBase } from './SayyehBanDropdownBase';

export interface SayyehBanPhoneCodeSelectProps {
  variant?: 'pill' | 'field';
  /** Selected value: dialing code e.g. "+98" (default), ISO countryCode, or countryNameId. */
  value?: string | number | null;
  valueKey?: 'phoneCode' | 'countryCode' | 'countryNameId';
  onChange: (value: string | number | '', item: CountryPhoneCodeItem | null) => void;
  phoneCodes?: readonly CountryPhoneCodeItem[];
  countries?: readonly CountryInfoItem[];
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
 * Reusable searchable Country Dialing / SMS Prefix selector backed by LanguageDB (Countries_GetPhoneCodes).
 * Displays CountryFlag, Country Name, ISO code, and LTR dialing prefix (+98, +1, +44).
 */
export const SayyehBanPhoneCodeSelect: React.FC<SayyehBanPhoneCodeSelectProps> = ({
  variant = 'field',
  value = '',
  valueKey = 'phoneCode',
  onChange,
  phoneCodes,
  countries,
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
  const [fetched, setFetched] = useState<CountryPhoneCodeItem[]>([]);
  const [fetching, setFetching] = useState(false);

  const resolvedApiBase = useMemo(
    () => resolveLanguageApiBaseUrl(apiBaseUrl, gatewayUrl, languagePrefix),
    [apiBaseUrl, gatewayUrl, languagePrefix]
  );

  useEffect(() => {
    if (phoneCodes && phoneCodes.length > 0) return;
    if (countries && countries.length > 0) return;
    if (!resolvedApiBase) return;

    let cancelled = false;
    setFetching(true);
    fetchCountryPhoneCodes(resolvedApiBase, { languageCode: activeLang })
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
  }, [phoneCodes, countries, resolvedApiBase, activeLang]);

  const options = useMemo<CountryPhoneCodeItem[]>(() => {
    if (phoneCodes && phoneCodes.length > 0) return [...phoneCodes];
    if (countries && countries.length > 0) {
      return countries
        .filter((c) => Boolean(c.phoneCode))
        .map((c) => ({
          countryNameId: c.countryNameId,
          countryCode: c.countryCode,
          countryName: c.countryName,
          nativeName: c.nativeName,
          phoneCode: c.phoneCode || '',
          defaultLanguageCode: c.defaultLanguageCode,
          textDirection: c.textDirection,
        }));
    }
    return fetched;
  }, [phoneCodes, countries, fetched]);

  const getItemValue = (o: CountryPhoneCodeItem): string | number => {
    if (valueKey === 'countryNameId') return o.countryNameId;
    if (valueKey === 'countryCode') return o.countryCode;
    return `${o.phoneCode}|${o.countryCode}`;
  };

  const normalizedIncomingValue = useMemo(() => {
    if (value === null || value === undefined || value === '') return '';
    if (valueKey !== 'phoneCode') return value;
    const raw = String(value).trim();
    if (raw.includes('|')) return raw;
    const matched = options.find((o) => o.phoneCode === raw);
    return matched ? `${matched.phoneCode}|${matched.countryCode}` : raw;
  }, [value, valueKey, options]);

  const handleRemoteSearch = useMemo(() => {
    if (!resolvedApiBase) return undefined;
    return (query: string) =>
      fetchCountryPhoneCodes(resolvedApiBase, {
        languageCode: activeLang,
        search: query,
      });
  }, [resolvedApiBase, activeLang]);

  return (
    <SayyehBanDropdownBase<CountryPhoneCodeItem>
      variant={variant}
      options={options}
      value={normalizedIncomingValue}
      onChange={(val, item) => {
        if (val === '' || !item) {
          onChange('', null);
          return;
        }
        if (valueKey === 'countryNameId') onChange(item.countryNameId, item);
        else if (valueKey === 'countryCode') onChange(item.countryCode, item);
        else onChange(item.phoneCode, item);
      }}
      onRemoteSearch={handleRemoteSearch}
      getOptionValue={getItemValue}
      getOptionLabel={(o) => `${o.phoneCode} — ${o.countryName}`}
      getOptionSearchText={(o) =>
        [
          o.phoneCode,
          o.phoneCode.replace('+', ''),
          o.countryCode,
          o.countryName,
          o.nativeName,
        ]
          .filter(Boolean)
          .join(' ')
      }
      renderValueIcon={(o) => (
        <CountryFlag
          countryCode={o.countryCode}
          languageCode={o.defaultLanguageCode}
          iranFlagSrc={iranFlagSrc}
          width={22}
          height={16}
        />
      )}
      renderTriggerValue={(o) =>
        o ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <CountryFlag
              countryCode={o.countryCode}
              languageCode={o.defaultLanguageCode}
              iranFlagSrc={iranFlagSrc}
              width={compact ? 22 : 24}
              height={compact ? 16 : 17}
            />
            <Typography
              variant="body2"
              dir="ltr"
              sx={{ fontFamily: 'monospace', fontWeight: 700 }}
            >
              {o.phoneCode}
            </Typography>
            {!compact && (
              <Typography variant="caption" color="text.secondary" noWrap>
                ({o.countryCode})
              </Typography>
            )}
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
            <CountryFlag
              countryCode={o.countryCode}
              languageCode={o.defaultLanguageCode}
              iranFlagSrc={iranFlagSrc}
              width={26}
              height={18}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                {o.countryName}
              </Typography>
              {o.nativeName && o.nativeName !== o.countryName && (
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                  {o.nativeName}
                </Typography>
              )}
            </Box>
          </Stack>

          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={o.phoneCode}
              sx={{ height: 22, fontSize: '0.75rem', fontWeight: 700, fontFamily: 'monospace', direction: 'ltr' }}
            />
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 700, fontFamily: 'monospace' }}
            >
              {o.countryCode}
            </Typography>
          </Stack>
        </Stack>
      )}
      label={label ?? mt('sb_phone_code_select_label', 'پیش‌شماره کشور', 'Country Calling Code')}
      placeholder={placeholder}
      searchPlaceholder={
        searchPlaceholder ??
        mt('sb_phone_code_search_placeholder', 'جستجوی پیش‌شماره (+98) یا نام کشور...', 'Search dialing code (+98) or country...')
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
      menuMinWidth={300}
      sx={sx}
    />
  );
};
