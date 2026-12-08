import React, { useCallback, useMemo, useState } from 'react';
import {
  Box,
  Chip,
  FormControlLabel,
  Stack,
  Switch,
  SxProps,
  Theme,
  Typography,
} from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import {
  buildTranslationLanguageOptions,
  TranslationLanguageOption,
} from '../languages/translationLanguageOptions';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { LanguageFlag } from './LanguageFlag';
import { useMuiTranslator } from './muiI18n';
import { SayyehBanSelect } from './SayyehBanSelect';
import { LanguageRecord } from './useLanguages';

export interface TranslationLanguageSelectProps {
  /** Full list of supported languages (e.g. from LanguageCodeList). */
  languages?: readonly LanguageRecord[];
  /** Optional localized language names (e.g. from LanguagesCodeGetAll for active UI language). */
  localizedLanguages?: readonly LanguageRecord[];
  /** Additional localized lists (e.g. English/Persian names) indexed for cross-language search. */
  extraLocalizedLanguages?: readonly LanguageRecord[];
  /** Currently selected 2-letter language code (or empty string). */
  value?: string | null;
  onChange: (languageCode: string, selectedOption: TranslationLanguageOption | null) => void;
  /** Language codes already translated for the current record. */
  translatedLanguageCodes?: readonly string[];
  /**
   * Controlled Boolean mode:
   * - true: show all languages
   * - false: show only untranslated languages (those absent from `translatedLanguageCodes`)
   */
  showAllLanguages?: boolean;
  /** Initial Boolean state when uncontrolled (defaults to false if `translatedLanguageCodes` is passed, else true). */
  defaultShowAllLanguages?: boolean;
  onShowAllLanguagesChange?: (showAll: boolean) => void;
  /** Show the Boolean Switch toggle above the AutoComplete (defaults to true when `translatedLanguageCodes` is passed). */
  showFilterToggle?: boolean;
  /** Optional async remote search callback (Redis -> Elasticsearch -> SQL Server). */
  onRemoteSearch?: (query: string) => Promise<readonly LanguageRecord[]>;
  iranFlagSrc?: string;
  label?: string;
  placeholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  loading?: boolean;
  allowEmpty?: boolean;
  emptyLabel?: string;
  languageCode?: string;
  sx?: SxProps<Theme>;
  noOptionsText?: string;
}

/**
 * Reusable searchable AutoComplete selector for translation languages.
 * Supports multi-language search (native name, localized name, code, region),
 * optional remote DB search (Redis -> Elasticsearch -> SQL Server), and a Boolean filter
 * (`showAllLanguages`: true = all languages, false = only untranslated languages for the record).
 */
export const TranslationLanguageSelect: React.FC<TranslationLanguageSelectProps> = ({
  languages = [],
  localizedLanguages = [],
  extraLocalizedLanguages = [],
  value = '',
  onChange,
  translatedLanguageCodes,
  showAllLanguages,
  defaultShowAllLanguages,
  onShowAllLanguagesChange,
  showFilterToggle,
  onRemoteSearch,
  iranFlagSrc,
  label,
  placeholder,
  size = 'medium',
  fullWidth = true,
  disabled = false,
  required = false,
  error = false,
  helperText,
  loading = false,
  allowEmpty = false,
  emptyLabel,
  languageCode,
  sx,
  noOptionsText,
}) => {
  const { mt } = useMuiTranslator(languageCode, 'rtl');
  const hasTranslationFilter = translatedLanguageCodes !== undefined;
  const isControlled = typeof showAllLanguages === 'boolean';

  const [internalShowAll, setInternalShowAll] = useState<boolean>(
    defaultShowAllLanguages ?? !hasTranslationFilter
  );

  const effectiveShowAll = isControlled ? Boolean(showAllLanguages) : internalShowAll;
  const shouldShowToggle = showFilterToggle ?? hasTranslationFilter;

  const { options, totalCount, untranslatedCount } = useMemo(
    () =>
      buildTranslationLanguageOptions({
        languages,
        localizedLanguages,
        extraLocalizedLanguages,
        translatedLanguageCodes: translatedLanguageCodes ?? [],
        showAllLanguages: effectiveShowAll,
      }),
    [languages, localizedLanguages, extraLocalizedLanguages, translatedLanguageCodes, effectiveShowAll]
  );

  const normalizedSelected = value ? normalizeLanguageCode(String(value), '') : '';
  const safeValue = useMemo(() => {
    if (!normalizedSelected) return '';
    if (!effectiveShowAll && hasTranslationFilter) {
      const existsInUntranslated = options.some((opt) => opt.code === normalizedSelected);
      if (!existsInUntranslated) return '';
    }
    return normalizedSelected;
  }, [normalizedSelected, effectiveShowAll, hasTranslationFilter, options]);

  const handleRemoteSearchMapped = useMemo(() => {
    if (!onRemoteSearch) return undefined;
    return async (query: string): Promise<readonly TranslationLanguageOption[]> => {
      const rawResults = await onRemoteSearch(query);
      if (!Array.isArray(rawResults) || rawResults.length === 0) return [];
      const built = buildTranslationLanguageOptions({
        languages: rawResults,
        localizedLanguages,
        extraLocalizedLanguages,
        translatedLanguageCodes: translatedLanguageCodes ?? [],
        showAllLanguages: effectiveShowAll,
      });
      return built.options;
    };
  }, [onRemoteSearch, localizedLanguages, extraLocalizedLanguages, translatedLanguageCodes, effectiveShowAll]);

  const handleToggleChange = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalShowAll(next);
      onShowAllLanguagesChange?.(next);
    },
    [isControlled, onShowAllLanguagesChange]
  );

  const allTranslatedEmpty = hasTranslationFilter && !effectiveShowAll && untranslatedCount === 0;
  const resolvedLabel = label ?? mt('common_language', 'کد زبان', 'Language');
  const resolvedPlaceholder = allTranslatedEmpty
    ? mt('sb_trans_all_done_chip', 'همه زبان‌ها ترجمه شده‌اند', 'All languages translated')
    : placeholder ??
      mt(
        'sb_trans_search_placeholder',
        'جستجوی کد یا نام زبان (فارسی، انگلیسی و...)...',
        'Search language code or name...'
      );
  const resolvedNoOptionsText = allTranslatedEmpty
    ? mt(
        'sb_trans_all_done_empty',
        'همه زبان‌ها برای این رکورد ترجمه شده‌اند.',
        'All languages have been translated for this record.'
      )
    : noOptionsText;

  return (
    <Box sx={sx}>
      {shouldShowToggle && (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 0.75,
            mb: 0.75,
          }}
        >
          <FormControlLabel
            sx={{ m: 0 }}
            control={
              <Switch
                size="small"
                checked={effectiveShowAll}
                disabled={disabled}
                onChange={(e) => handleToggleChange(e.target.checked)}
              />
            }
            label={
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                {effectiveShowAll
                  ? mt(
                      'sb_trans_show_all_languages',
                      'نمایش همه زبان‌ها ({{count}})',
                      'Show all languages ({{count}})',
                      { count: totalCount }
                    )
                  : mt(
                      'sb_trans_only_untranslated',
                      'فقط زبان‌های ترجمه‌نشده ({{count}})',
                      'Untranslated languages only ({{count}})',
                      { count: untranslatedCount }
                    )}
              </Typography>
            }
          />
          <Chip
            size="small"
            variant="outlined"
            color={untranslatedCount === 0 ? 'success' : 'info'}
            label={
              untranslatedCount === 0
                ? mt('sb_trans_all_done_chip', 'همه زبان‌ها ترجمه شده‌اند', 'All languages translated')
                : mt('sb_trans_remaining_chip', '{{count}} ترجمه‌نشده', '{{count}} untranslated', {
                    count: untranslatedCount,
                  })
            }
          />
        </Stack>
      )}

      <SayyehBanSelect<TranslationLanguageOption>
        fullWidth={fullWidth}
        size={size}
        disabled={disabled}
        required={required}
        disableNativeRequired
        error={error}
        helperText={helperText}
        loading={loading}
        allowEmpty={allowEmpty}
        emptyLabel={emptyLabel}
        languageCode={languageCode}
        label={resolvedLabel}
        placeholder={resolvedPlaceholder}
        noOptionsText={resolvedNoOptionsText}
        value={safeValue}
        options={options}
        getOptionValue={(opt) => opt.code}
        getOptionLabel={(opt) => opt.label}
        getOptionSearchText={(opt) => opt.searchText}
        onRemoteSearch={handleRemoteSearchMapped}
        renderValueIcon={(opt) => (
          <LanguageFlag
            languageCode={opt.code}
            regionCode={opt.regionCode}
            iranFlagSrc={iranFlagSrc}
            width={20}
            height={15}
          />
        )}
        renderOptionContent={(opt) => (
          <Box
            dir={opt.textDirection}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              gap: 1.25,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
              <LanguageFlag
                languageCode={opt.code}
                regionCode={opt.regionCode}
                iranFlagSrc={iranFlagSrc}
                width={22}
                height={16}
              />
              <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
                {opt.nativeName}
              </Typography>
              {opt.localizedName && opt.localizedName !== opt.nativeName && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  ({opt.localizedName})
                </Typography>
              )}
            </Box>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexShrink: 0 }}>
              {effectiveShowAll && opt.isTranslated && (
                <CheckCircleRoundedIcon color="success" sx={{ fontSize: 16 }} />
              )}
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontFamily: 'monospace', fontWeight: 600 }}
              >
                {opt.code.toUpperCase()}
              </Typography>
            </Stack>
          </Box>
        )}
        onChange={(nextVal, selectedOpt) => {
          const code = nextVal ? normalizeLanguageCode(String(nextVal), '') : '';
          onChange(code, selectedOpt);
        }}
      />
    </Box>
  );
};

export default TranslationLanguageSelect;
