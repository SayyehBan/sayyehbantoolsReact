import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  CircularProgress,
  InputAdornment,
  ListSubheader,
  MenuItem,
  Select,
  SelectChangeEvent,
  SxProps,
  TextField,
  Theme,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { normalizeLanguageSearchText } from '../languages/translationLanguageOptions';
import { useMuiTranslator } from './muiI18n';
import { SayyehBanSelect } from './SayyehBanSelect';

export interface SayyehBanDropdownBaseProps<T> {
  variant?: 'pill' | 'field';
  options: readonly T[];
  value?: string | number | null;
  onChange: (value: string | number | '', selectedOption: T | null) => void;
  getOptionValue: (option: T) => string | number;
  getOptionLabel: (option: T) => string;
  getOptionSearchText?: (option: T) => string;
  renderOptionRow: (option: T, isSelected: boolean) => React.ReactNode;
  renderTriggerValue?: (option: T | null) => React.ReactNode;
  renderValueIcon?: (option: T) => React.ReactNode;
  onRemoteSearch?: (query: string) => Promise<readonly T[]>;
  remoteSearchMode?: 'whenEmpty' | 'always';
  debounceMs?: number;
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
  searchable?: boolean;
  allowEmpty?: boolean;
  emptyLabel?: string;
  languageCode?: string;
  menuMinWidth?: number;
  menuMaxHeight?: number;
  compact?: boolean;
  sx?: SxProps<Theme>;
}

/**
 * Shared dropdown engine powering Language, Country, TimeZone, and PhoneCode selectors.
 * - `variant="pill"` renders a rounded pill trigger + sticky search menu (matching SayehBan header pickers).
 * - `variant="field"` renders a searchable MUI Autocomplete form field.
 */
export function SayyehBanDropdownBase<T>({
  variant = 'field',
  options,
  value = '',
  onChange,
  getOptionValue,
  getOptionLabel,
  getOptionSearchText,
  renderOptionRow,
  renderTriggerValue,
  renderValueIcon,
  onRemoteSearch,
  remoteSearchMode = 'whenEmpty',
  debounceMs = 300,
  label,
  placeholder,
  searchPlaceholder,
  size = 'small',
  fullWidth = true,
  disabled = false,
  required = false,
  error = false,
  helperText,
  loading = false,
  searchable = true,
  allowEmpty = false,
  emptyLabel,
  languageCode,
  menuMinWidth = 280,
  menuMaxHeight = 360,
  compact = false,
  sx,
}: SayyehBanDropdownBaseProps<T>) {
  const { mt } = useMuiTranslator(languageCode, 'rtl');
  const [searchText, setSearchText] = useState('');
  const [remoteOptions, setRemoteOptions] = useState<readonly T[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const requestIdRef = useRef(0);

  const mergedOptions = useMemo(() => {
    const map = new Map<string, T>();
    for (const opt of options) {
      map.set(String(getOptionValue(opt)), opt);
    }
    for (const opt of remoteOptions) {
      const k = String(getOptionValue(opt));
      if (!map.has(k)) map.set(k, opt);
    }
    return Array.from(map.values());
  }, [options, remoteOptions, getOptionValue]);

  const normalizedValue = value === null || value === undefined ? '' : String(value);

  const filteredItems = useMemo(() => {
    const q = normalizeLanguageSearchText(searchText);
    if (!q) return mergedOptions;
    return mergedOptions.filter((opt) => {
      const lbl = normalizeLanguageSearchText(getOptionLabel(opt));
      const val = normalizeLanguageSearchText(String(getOptionValue(opt)));
      const extra = normalizeLanguageSearchText(getOptionSearchText?.(opt));
      return lbl.includes(q) || val.includes(q) || extra.includes(q);
    });
  }, [mergedOptions, searchText, getOptionLabel, getOptionValue, getOptionSearchText]);

  useEffect(() => {
    if (variant !== 'pill' || !onRemoteSearch) return;
    const q = searchText.trim();
    if (!q || filteredItems.length > 0) {
      setRemoteLoading(false);
      return;
    }
    const reqId = ++requestIdRef.current;
    setRemoteLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await onRemoteSearch(q);
        if (requestIdRef.current === reqId && Array.isArray(res)) {
          setRemoteOptions(res);
        }
      } catch {
        // ignore search errors
      } finally {
        if (requestIdRef.current === reqId) setRemoteLoading(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [variant, searchText, filteredItems.length, onRemoteSearch]);

  const handlePillChange = useCallback(
    (e: SelectChangeEvent<string>) => {
      const val = String(e.target.value ?? '');
      const matched = mergedOptions.find((o) => String(getOptionValue(o)) === val) || null;
      onChange(val, matched);
    },
    [mergedOptions, getOptionValue, onChange]
  );

  if (variant === 'field') {
    return (
      <SayyehBanSelect<T>
        options={options}
        value={value}
        onChange={onChange}
        getOptionValue={getOptionValue}
        getOptionLabel={getOptionLabel}
        getOptionSearchText={getOptionSearchText}
        renderOptionContent={(opt) => renderOptionRow(opt, String(getOptionValue(opt)) === normalizedValue)}
        renderValueIcon={renderValueIcon}
        onRemoteSearch={onRemoteSearch}
        remoteSearchMode={remoteSearchMode}
        debounceMs={debounceMs}
        label={label}
        placeholder={placeholder}
        size={size}
        fullWidth={fullWidth}
        disabled={disabled}
        required={required}
        error={error}
        helperText={helperText}
        loading={loading}
        searchable={searchable}
        allowEmpty={allowEmpty}
        emptyLabel={emptyLabel}
        languageCode={languageCode}
        menuMinWidth={menuMinWidth}
        menuMaxHeight={menuMaxHeight}
        sx={sx}
      />
    );
  }

  return (
    <Select
      value={normalizedValue}
      onChange={handlePillChange}
      onClose={() => setSearchText('')}
      size="small"
      displayEmpty
      disabled={disabled}
      sx={{
        borderRadius: 999,
        minWidth: compact ? 130 : 175,
        '& .MuiSelect-select': {
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          py: 0.7,
          px: 1.5,
        },
        ...sx,
      }}
      MenuProps={{
        autoFocus: false,
        slotProps: {
          paper: {
            sx: {
              maxHeight: menuMaxHeight,
              minWidth: menuMinWidth,
              borderRadius: 3,
              mt: 0.75,
            },
          },
        },
      }}
      renderValue={(val) => {
        if (loading && mergedOptions.length === 0) {
          return <CircularProgress size={16} />;
        }
        const matched = mergedOptions.find((o) => String(getOptionValue(o)) === String(val)) || null;
        if (renderTriggerValue) return renderTriggerValue(matched);
        if (!matched) {
          return (
            <Typography variant="body2" color="text.secondary">
              {placeholder || label || mt('sb_select_all', 'انتخاب...', 'Select...')}
            </Typography>
          );
        }
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {renderValueIcon?.(matched)}
            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
              {getOptionLabel(matched)}
            </Typography>
          </Box>
        );
      }}
    >
      {searchable && (
        <ListSubheader
          sx={{
            bgcolor: 'background.paper',
            pt: 1,
            pb: 1,
            position: 'sticky',
            top: 0,
            zIndex: 2,
          }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <TextField
            size="small"
            fullWidth
            autoFocus
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder={
              searchPlaceholder ||
              mt('sb_select_search_placeholder', 'جستجو...', 'Search...')
            }
            slotProps={{
              input: {
                sx: { borderRadius: 2.5 },
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: remoteLoading ? (
                  <InputAdornment position="end">
                    <CircularProgress size={16} />
                  </InputAdornment>
                ) : undefined,
              },
            }}
          />
        </ListSubheader>
      )}

      {filteredItems.length === 0 ? (
        <MenuItem disabled>
          <Typography variant="body2" color="text.secondary">
            {remoteLoading
              ? mt('sb_select_searching', 'در حال جستجو در دیتابیس...', 'Searching database...')
              : mt('sb_select_no_options', 'موردی یافت نشد', 'No options found')}
          </Typography>
        </MenuItem>
      ) : (
        filteredItems.map((opt) => {
          const valStr = String(getOptionValue(opt));
          const isSelected = valStr === normalizedValue;
          return (
            <MenuItem
              key={valStr}
              value={valStr}
              selected={isSelected}
              sx={{ py: 1, px: 1.75 }}
            >
              {renderOptionRow(opt, isSelected)}
            </MenuItem>
          );
        })
      )}
    </Select>
  );
}
