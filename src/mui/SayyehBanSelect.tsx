import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Autocomplete,
  Box,
  CircularProgress,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  SxProps,
  TextField,
  Theme,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { normalizeLanguageSearchText } from '../languages/translationLanguageOptions';
import { useMuiTranslator } from './muiI18n';

export interface SayyehBanSelectProps<T = any> {
  options: readonly T[];
  value?: string | number | null;
  onChange: (value: string | number | '', selectedOption: T | null) => void;
  getOptionValue?: (option: T) => string | number;
  getOptionLabel?: (option: T) => string;
  getOptionSearchText?: (option: T) => string;
  renderOptionContent?: (option: T) => React.ReactNode;
  renderValueIcon?: (option: T) => React.ReactNode;
  selectedOptionFallback?: T | null;
  /** Async search callback invoked when local search yields no match (or always). */
  onRemoteSearch?: (query: string) => Promise<readonly T[]>;
  remoteSearchMode?: 'whenEmpty' | 'always';
  debounceMs?: number;
  allowEmpty?: boolean;
  emptyLabel?: string;
  label?: string;
  placeholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** Render the required asterisk on the label without native HTML5 input validation popup. */
  disableNativeRequired?: boolean;
  error?: boolean;
  helperText?: string;
  loading?: boolean;
  searchable?: boolean;
  languageCode?: string;
  menuMinWidth?: number;
  menuMaxHeight?: number;
  sx?: SxProps<Theme>;
  noOptionsText?: string;
}

const EMPTY_SENTINEL = '__SB_EMPTY__';

const SelectLoadingContext = createContext(false);

const StableSelectPaper = (paperProps: any) => {
  const isLoading = useContext(SelectLoadingContext);
  const { children, sx, ...rest } = paperProps;
  return (
    <Paper {...rest} sx={{ overflow: 'hidden', ...sx }}>
      <Box sx={{ height: 3, width: '100%', overflow: 'hidden' }}>
        {isLoading && <LinearProgress sx={{ height: 3 }} />}
      </Box>
      {children}
    </Paper>
  );
};

function defaultGetValue<T>(opt: T): string | number {
  if (opt !== null && typeof opt === 'object') {
    const rec = opt as Record<string, any>;
    if (rec.value !== undefined) return rec.value;
    if (rec.id !== undefined) return rec.id;
    if (rec.code !== undefined) return rec.code;
  }
  return String(opt ?? '');
}

function defaultGetLabel<T>(opt: T): string {
  if (opt !== null && typeof opt === 'object') {
    const rec = opt as Record<string, any>;
    if (rec.label !== undefined) return String(rec.label);
    if (rec.name !== undefined) return String(rec.name);
    if (rec.title !== undefined) return String(rec.title);
  }
  return String(opt ?? '');
}

/**
 * Reusable searchable Dropdown / Select component for both static and dynamic DB-backed lists.
 * Searches locally across loaded options first, and automatically falls back to `onRemoteSearch`
 * when no local match is found.
 */
export function SayyehBanSelect<T = any>({
  options = [],
  value = '',
  onChange,
  getOptionValue = defaultGetValue,
  getOptionLabel = defaultGetLabel,
  getOptionSearchText,
  renderOptionContent,
  renderValueIcon,
  selectedOptionFallback = null,
  onRemoteSearch,
  remoteSearchMode = 'whenEmpty',
  debounceMs = 300,
  allowEmpty = false,
  emptyLabel,
  label,
  placeholder,
  size = 'small',
  fullWidth = true,
  disabled = false,
  required = false,
  disableNativeRequired = false,
  error = false,
  helperText,
  loading = false,
  searchable = true,
  languageCode,
  menuMinWidth,
  menuMaxHeight,
  sx,
  noOptionsText,
}: SayyehBanSelectProps<T>) {
  const { mt } = useMuiTranslator(languageCode, 'rtl');
  const [inputValue, setInputValue] = useState('');
  const [remoteOptions, setRemoteOptions] = useState<readonly T[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const discoveredRef = useRef<Map<string, T>>(new Map());
  const requestIdRef = useRef(0);
  const onRemoteSearchRef = useRef(onRemoteSearch);
  onRemoteSearchRef.current = onRemoteSearch;

  const resolvedEmptyLabel = emptyLabel || mt('sb_select_all', 'همه', 'All');

  // Cache every seen option so selected items remain resolvable even after filtering
  const mergedOptions = useMemo(() => {
    const map = new Map<string, T>();
    for (const opt of options) {
      const k = String(getOptionValue(opt));
      map.set(k, opt);
      discoveredRef.current.set(k, opt);
    }
    for (const opt of remoteOptions) {
      const k = String(getOptionValue(opt));
      if (!map.has(k)) map.set(k, opt);
      discoveredRef.current.set(k, opt);
    }
    if (selectedOptionFallback) {
      const k = String(getOptionValue(selectedOptionFallback));
      if (!map.has(k)) map.set(k, selectedOptionFallback);
      discoveredRef.current.set(k, selectedOptionFallback);
    }
    return Array.from(map.values());
  }, [options, remoteOptions, selectedOptionFallback, getOptionValue]);

  const normalizedValue = value === null || value === undefined ? '' : String(value);

  const selectedOption = useMemo(() => {
    if (normalizedValue === '') return null;
    return (
      mergedOptions.find((opt) => String(getOptionValue(opt)) === normalizedValue) ||
      discoveredRef.current.get(normalizedValue) ||
      null
    );
  }, [mergedOptions, normalizedValue, getOptionValue]);

  const matchesQuery = useCallback(
    (opt: T, qLower: string): boolean => {
      const normQ = normalizeLanguageSearchText(qLower);
      if (!normQ) return true;
      const lbl = normalizeLanguageSearchText(getOptionLabel(opt));
      const val = normalizeLanguageSearchText(String(getOptionValue(opt) ?? ''));
      const extra = normalizeLanguageSearchText(getOptionSearchText?.(opt));
      return lbl.includes(normQ) || val.includes(normQ) || extra.includes(normQ);
    },
    [getOptionLabel, getOptionValue, getOptionSearchText]
  );

  useEffect(() => {
    const remoteFn = onRemoteSearchRef.current;
    if (!searchable || !remoteFn || !open) return;
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setRemoteOptions([]);
      setRemoteLoading(false);
      return;
    }

    // Avoid firing remote search when input equals the currently selected label
    if (selectedOption && trimmed === getOptionLabel(selectedOption).trim()) {
      return;
    }

    const qLower = trimmed.toLowerCase();
    const hasLocalMatch = options.some((opt) => matchesQuery(opt, qLower));
    if (remoteSearchMode === 'whenEmpty' && hasLocalMatch) {
      setRemoteLoading(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    setRemoteLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await onRemoteSearchRef.current?.(trimmed);
        if (requestIdRef.current === reqId) {
          setRemoteOptions(Array.isArray(res) ? res : []);
        }
      } catch {
        if (requestIdRef.current === reqId) {
          setRemoteOptions([]);
        }
      } finally {
        if (requestIdRef.current === reqId) {
          setRemoteLoading(false);
        }
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [
    searchable,
    inputValue,
    open,
    remoteSearchMode,
    debounceMs,
    options,
    selectedOption,
    getOptionLabel,
    matchesQuery,
  ]);

  type OptionWrapper =
    | { kind: 'empty' }
    | { kind: 'item'; item: T; key: string };

  const wrappedOptions: OptionWrapper[] = useMemo(() => {
    const list: OptionWrapper[] = [];
    if (allowEmpty) {
      list.push({ kind: 'empty' });
    }
    for (const item of mergedOptions) {
      list.push({
        kind: 'item',
        item,
        key: String(getOptionValue(item)),
      });
    }
    return list;
  }, [allowEmpty, mergedOptions, getOptionValue]);

  const wrappedValue: OptionWrapper | null = useMemo(() => {
    if (normalizedValue === '') {
      return allowEmpty ? { kind: 'empty' } : null;
    }
    if (selectedOption) {
      return {
        kind: 'item',
        item: selectedOption,
        key: String(getOptionValue(selectedOption)),
      };
    }
    return null;
  }, [normalizedValue, allowEmpty, selectedOption, getOptionValue]);

  // If searchable=false, render a lightweight MUI TextField select
  if (!searchable) {
    return (
      <TextField
        select
        fullWidth={fullWidth}
        size={size}
        label={label}
        value={normalizedValue}
        disabled={disabled}
        required={required}
        error={error}
        helperText={helperText}
        sx={sx}
        onChange={(e) => {
          const nextVal = e.target.value;
          if (nextVal === '') {
            onChange('', null);
            return;
          }
          const found =
            mergedOptions.find((opt) => String(getOptionValue(opt)) === String(nextVal)) || null;
          onChange(found ? getOptionValue(found) : nextVal, found);
        }}
      >
        {allowEmpty && <MenuItem value="">{resolvedEmptyLabel}</MenuItem>}
        {mergedOptions.map((opt) => {
          const val = String(getOptionValue(opt));
          return (
            <MenuItem key={val} value={val}>
              {renderOptionContent ? (
                renderOptionContent(opt)
              ) : (
                <Typography variant="body2">{getOptionLabel(opt)}</Typography>
              )}
            </MenuItem>
          );
        })}
      </TextField>
    );
  }

  const isLoadingNow = Boolean(loading || remoteLoading);

  return (
    <SelectLoadingContext.Provider value={isLoadingNow}>
    <Autocomplete<OptionWrapper, false, boolean, false>
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      clearOnBlur={false}
      fullWidth={fullWidth}
      size={size}
      disabled={disabled}
      disableClearable={!allowEmpty && required && !disableNativeRequired}
      options={wrappedOptions}
      loading={isLoadingNow}
      loadingText={mt('sb_select_searching', 'در حال جستجو در دیتابیس...', 'Searching database...')}
      noOptionsText={noOptionsText || mt('sb_select_no_options', 'موردی یافت نشد', 'No options found')}
      slots={{ paper: StableSelectPaper }}
      slotProps={{
        popper: {
          placement: 'bottom-start',
          sx: {
            minWidth: menuMinWidth ?? 320,
            maxWidth: 'min(92vw, 540px)',
          },
        },
        listbox: {
          sx: {
            maxHeight: menuMaxHeight ?? 360,
          },
        },
      }}
      value={wrappedValue as any}
      onChange={(_event, newValue) => {
        if (!newValue || (newValue as OptionWrapper).kind === 'empty') {
          onChange('', null);
          return;
        }
        const item = (newValue as { kind: 'item'; item: T }).item;
        onChange(getOptionValue(item), item);
      }}
      onInputChange={(_event, newInput, reason) => {
        if (reason === 'input' || reason === 'clear') {
          setInputValue(newInput);
        } else if (reason === 'reset' && selectedOption) {
          setInputValue(getOptionLabel(selectedOption));
        }
      }}
      getOptionLabel={(opt) => {
        if (opt.kind === 'empty') return resolvedEmptyLabel;
        return getOptionLabel(opt.item);
      }}
      isOptionEqualToValue={(opt, val) => {
        if (opt.kind === 'empty' && val.kind === 'empty') return true;
        if (opt.kind === 'item' && val.kind === 'item') return opt.key === val.key;
        return false;
      }}
      filterOptions={(opts, state) => {
        const q = state.inputValue.trim().toLowerCase();
        if (!q) return opts;

        const localFiltered = opts.filter((w) => {
          if (w.kind === 'empty') {
            return normalizeLanguageSearchText(resolvedEmptyLabel).includes(normalizeLanguageSearchText(q));
          }
          return matchesQuery(w.item, q);
        });

        // Always include fresh remote hits alongside local matches when remoteSearchMode === 'always'
        if (remoteSearchMode === 'always' && remoteOptions.length > 0) {
          const seen = new Set<string>();
          const combined: OptionWrapper[] = [];
          for (const w of localFiltered) {
            if (w.kind === 'empty') {
              combined.push(w);
              continue;
            }
            seen.add(w.key);
            combined.push(w);
          }
          for (const r of remoteOptions) {
            const rk = String(getOptionValue(r));
            if (!seen.has(rk)) {
              const found = opts.find((w) => w.kind === 'item' && w.key === rk);
              if (found) {
                seen.add(rk);
                combined.push(found);
              }
            }
          }
          return combined;
        }
        if (localFiltered.length > 0) return localFiltered;
        if (remoteOptions.length > 0) {
          const remoteKeys = new Set(remoteOptions.map((r) => String(getOptionValue(r))));
          return opts.filter((w) => w.kind === 'item' && remoteKeys.has(w.key));
        }
        return [];
      }}
      renderOption={(props, opt) => {
        const { key: _reactKey, ...liProps } = props as any;
        if (opt.kind === 'empty') {
          return (
            <Box component="li" key={EMPTY_SENTINEL} {...liProps}>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                {resolvedEmptyLabel}
              </Typography>
            </Box>
          );
        }
        return (
          <Box component="li" key={opt.key} {...liProps}>
            {renderOptionContent ? (
              renderOptionContent(opt.item)
            ) : (
              <Typography variant="body2">{getOptionLabel(opt.item)}</Typography>
            )}
          </Box>
        );
      }}
      sx={sx}
      renderInput={(params) => {
        const startIcon =
          selectedOption && renderValueIcon ? renderValueIcon(selectedOption) : null;
        return (
          <TextField
            {...params}
            fullWidth
            label={label}
            placeholder={placeholder}
            required={required && !disableNativeRequired}
            error={error}
            helperText={helperText}
            slotProps={{
              ...params.slotProps,
              inputLabel: {
                ...params.slotProps.inputLabel,
                required: Boolean(required),
              } as any,
              input: {
                ...params.slotProps.input,
                startAdornment: (
                  <>
                    {startIcon ? (
                      <InputAdornment position="start" sx={{ mr: 0.5 }}>
                        {startIcon}
                      </InputAdornment>
                    ) : !selectedOption ? (
                      <InputAdornment position="start" sx={{ mr: 0 }}>
                        <SearchRoundedIcon fontSize="small" color="action" />
                      </InputAdornment>
                    ) : null}
                    {params.slotProps.input.startAdornment}
                  </>
                ),
                endAdornment: (
                  <>
                    {isLoadingNow ? <CircularProgress color="inherit" size={16} /> : null}
                    {params.slotProps.input.endAdornment}
                  </>
                ),
              },
            }}
          />
        );
      }}
    />
    </SelectLoadingContext.Provider>
  );
}

export default SayyehBanSelect;
