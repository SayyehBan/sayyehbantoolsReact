import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Autocomplete,
  Avatar,
  Box,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  LinearProgress,
  Paper,
  Stack,
  SxProps,
  TextField,
  Theme,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import { cleanString } from '../converters/stringExtensions';
import { normalizeLanguageSearchText } from '../languages/translationLanguageOptions';
import { formatGroupedCount, useMuiTranslator } from './muiI18n';

export interface MultiColumnDef<T = any> {
  key: string;
  header?: string;
  width?: number | string;
  minWidth?: number | string;
  flex?: number;
  align?: 'left' | 'center' | 'right';
  render: (item: T) => React.ReactNode;
}

export interface MultiColumnSearchMeta {
  source?: string;
  cachedCount?: number;
  totalMatched?: number;
  tookMs?: number;
}

export interface MultiColumnRemoteResponse<T> {
  items: readonly T[];
  meta?: MultiColumnSearchMeta;
}

export interface SayyehBanMultiColumnSelectProps<T = any> {
  options?: readonly T[];
  value?: string | number | null;
  onChange: (value: string | number | '', selectedOption: T | null) => void;
  getOptionValue: (option: T) => string | number;
  getOptionLabel: (option: T) => string;
  getOptionSearchText?: (option: T) => string;
  /** Optional image URL/base64 extractor for each row (displays avatar beside columns when present). */
  getOptionImage?: (option: T) => string | null | undefined;
  /** Optional initials/fallback text when image is missing or fails to load. */
  getImageFallbackText?: (option: T) => string;
  /** Avatar/thumbnail size in px (default: 42). */
  imageSize?: number;
  /** Avatar shape (default: 'rounded'). */
  imageShape?: 'rounded' | 'circular' | 'square';
  /** Show placeholder avatar icon when `getOptionImage` returns empty (default: false — shows image only if present, or set true). */
  showImagePlaceholder?: boolean;
  /** Structured column definitions rendered horizontally in each dropdown row. */
  columns?: readonly MultiColumnDef<T>[];
  /** Optional sticky header row for `columns`. */
  showColumnHeaders?: boolean;
  /** Optional custom full row renderer (placed beside the image if `getOptionImage` is provided). */
  renderRow?: (option: T, isSelected: boolean) => React.ReactNode;
  /** Optional access-level / permission filter predicate applied to options. */
  filterOption?: (option: T) => boolean;
  /** Optional async remote search callback (supports returning array or `{ items, meta }`). */
  onRemoteSearch?: (
    query: string,
    take: number,
    signal?: AbortSignal
  ) => Promise<MultiColumnRemoteResponse<T> | readonly T[]>;
  /** Number of items to request on remote search (default: 25). */
  take?: number;
  /** Optional expanded take when clicking the refresh/load-more button (default: 100). */
  loadMoreTake?: number;
  debounceMs?: number;
  label?: string;
  placeholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  disabled?: boolean;
  required?: boolean;
  allowEmpty?: boolean;
  error?: boolean;
  helperText?: string;
  loading?: boolean;
  languageCode?: string;
  menuMinWidth?: number;
  menuMaxHeight?: number;
  /** Show Redis/Elastic/SQL search telemetry & tooltip (default: false unless remote meta is returned). */
  showSearchMeta?: boolean;
  searchTooltipTitle?: React.ReactNode;
  /** Move focus to next control on Enter when dropdown is closed (default: false). */
  enterToTab?: boolean;
  noOptionsText?: string;
  sx?: SxProps<Theme>;
}

interface DropdownFooterCtx {
  loading: boolean;
  meta: MultiColumnSearchMeta;
  showFooter: boolean;
  sourceText: string;
  durationText: string;
  headerColumns?: readonly MultiColumnDef<any>[];
  showHeaders: boolean;
}

const MultiColumnFooterContext = createContext<DropdownFooterCtx>({
  loading: false,
  meta: {},
  showFooter: false,
  sourceText: '',
  durationText: '',
  headerColumns: undefined,
  showHeaders: false,
});

const StableMultiColumnPaper = (paperProps: any) => {
  const { loading, showFooter, sourceText, durationText, headerColumns, showHeaders } =
    useContext(MultiColumnFooterContext);
  const { children, sx, ...rest } = paperProps;
  return (
    <Paper {...rest} sx={{ overflow: 'hidden', ...sx }}>
      <Box sx={{ height: 3, width: '100%', overflow: 'hidden' }}>
        {loading && <LinearProgress sx={{ height: 3 }} />}
      </Box>
      {showHeaders && headerColumns && headerColumns.length > 0 && (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            px: 1.5,
            py: 0.6,
            borderBottom: 1,
            borderColor: 'divider',
            bgcolor: 'action.hover',
          }}
        >
          {headerColumns.map((col) => (
            <Typography
              key={col.key}
              variant="caption"
              sx={{
                fontWeight: 700,
                color: 'text.secondary',
                width: col.width,
                minWidth: col.minWidth,
                flex: col.width ? undefined : col.flex ?? 1,
                textAlign: col.align || 'inherit',
              }}
              noWrap
            >
              {col.header || col.key}
            </Typography>
          ))}
        </Stack>
      )}
      {children}
      {(showFooter || loading) && (
        <Box
          sx={{
            px: 1.25,
            py: 0.5,
            minHeight: 28,
            borderTop: 1,
            borderColor: 'divider',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            bgcolor: 'background.paper',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            {sourceText}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {durationText}
          </Typography>
        </Box>
      )}
    </Paper>
  );
};

function normalizeImageUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  if (!s) return undefined;
  if (
    s.startsWith('http://') ||
    s.startsWith('https://') ||
    s.startsWith('data:') ||
    s.startsWith('blob:') ||
    s.startsWith('/')
  ) {
    return s;
  }
  return `data:image/jpeg;base64,${s}`;
}

function resolveSourceLabel(src: string | undefined, mt: ReturnType<typeof useMuiTranslator>['mt']): string {
  if (src === 'redis') return mt('sb_citizen_source_redis', 'کش Redis', 'Redis Cache');
  if (src === 'elasticsearch') return mt('sb_citizen_source_elastic', 'الستیک‌سرچ', 'Elasticsearch');
  return mt('sb_citizen_source_sql', 'اسکیوال سرور', 'SQL Server');
}

/**
 * React / MUI equivalent of Windows `cmbboxDGV.cs`:
 * Multi-column searchable dropdown with optional item image/avatar, normalized multi-word search,
 * remote 3-layer search telemetry, and access-level filtering.
 */
export function SayyehBanMultiColumnSelect<T = any>({
  options = [],
  value = '',
  onChange,
  getOptionValue,
  getOptionLabel,
  getOptionSearchText,
  getOptionImage,
  getImageFallbackText,
  imageSize = 42,
  imageShape = 'rounded',
  showImagePlaceholder = false,
  columns,
  showColumnHeaders = false,
  renderRow,
  filterOption,
  onRemoteSearch,
  take = 25,
  loadMoreTake = 100,
  debounceMs = 300,
  label,
  placeholder,
  size = 'small',
  fullWidth = true,
  disabled = false,
  required = false,
  allowEmpty = true,
  error = false,
  helperText,
  loading = false,
  languageCode,
  menuMinWidth = 380,
  menuMaxHeight = 360,
  showSearchMeta = false,
  searchTooltipTitle,
  enterToTab = false,
  noOptionsText,
  sx,
}: SayyehBanMultiColumnSelectProps<T>) {
  const theme = useTheme();
  const { mt, lang } = useMuiTranslator(languageCode, 'rtl');
  const isRemote = Boolean(onRemoteSearch);

  const [remoteOptions, setRemoteOptions] = useState<readonly T[]>([]);
  const [discoveredMap, setDiscoveredMap] = useState<Record<string, T>>({});
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [meta, setMeta] = useState<MultiColumnSearchMeta>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const abortRef = useRef<AbortController | null>(null);
  const reqSeqRef = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastQueryRef = useRef('');
  const lastSyncedKeyRef = useRef('');
  const onRemoteSearchRef = useRef(onRemoteSearch);
  const getOptionValueRef = useRef(getOptionValue);
  const getOptionLabelRef = useRef(getOptionLabel);

  onRemoteSearchRef.current = onRemoteSearch;
  getOptionValueRef.current = getOptionValue;
  getOptionLabelRef.current = getOptionLabel;

  const normalizedValue = value === null || value === undefined ? '' : String(value);

  const runRemote = useCallback(
    async (rawQuery = '', forceLimit = take, resetCache = false) => {
      const fn = onRemoteSearchRef.current;
      if (!fn) return [];
      const cleaned = cleanString(rawQuery, lang);
      lastQueryRef.current = cleaned;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++reqSeqRef.current;
      const t0 = Date.now();
      setRemoteLoading(true);
      try {
        const res = await fn(cleaned, forceLimit, controller.signal);
        if (reqSeqRef.current !== reqId) return [];
        const items = Array.isArray(res)
          ? res
          : (res as MultiColumnRemoteResponse<T>)?.items || [];
        const resMeta = Array.isArray(res)
          ? undefined
          : (res as MultiColumnRemoteResponse<T>)?.meta;
        const clientMs = Math.max(1, Date.now() - t0);

        setDiscoveredMap((prev) => {
          const next = resetCache ? {} : { ...prev };
          for (const item of items) {
            const k = String(getOptionValueRef.current(item) ?? '');
            if (k) next[k] = item;
          }
          return next;
        });
        setRemoteOptions(items);
        setMeta({
          source: resMeta?.source || 'sql',
          cachedCount: resMeta?.cachedCount ?? items.length,
          totalMatched: resMeta?.totalMatched ?? items.length,
          tookMs: resMeta?.tookMs && resMeta.tookMs > 0 ? resMeta.tookMs : clientMs,
        });
        return items;
      } catch (err: any) {
        if (err?.name !== 'AbortError' && reqSeqRef.current === reqId) {
          setRemoteOptions([]);
        }
        return [];
      } finally {
        if (reqSeqRef.current === reqId) {
          setRemoteLoading(false);
        }
      }
    },
    [lang, take]
  );

  useEffect(() => {
    if (!isRemote) return;
    const timer = setTimeout(() => {
      void runRemote('', take, true);
    }, 0);
    return () => {
      clearTimeout(timer);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, [isRemote, runRemote, take]);

  // Resolve pre-filled IDs when not in current options
  useEffect(() => {
    if (!isRemote || !normalizedValue || discoveredMap[normalizedValue]) return;
    const looksLikeId =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalizedValue) ||
      /^\d+$/.test(normalizedValue);
    if (!looksLikeId) return;

    let cancelled = false;
    onRemoteSearchRef
      .current?.(normalizedValue, 5)
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res)
          ? res
          : (res as MultiColumnRemoteResponse<T>)?.items || [];
        if (items.length > 0) {
          setDiscoveredMap((prev) => {
            const next = { ...prev };
            for (const item of items) {
              const k = String(getOptionValueRef.current(item) ?? '');
              if (k) next[k] = item;
            }
            return next;
          });
          setRemoteOptions((prev) => {
            const existingKeys = new Set(prev.map((x) => String(getOptionValueRef.current(x))));
            const missing = items.filter((x) => !existingKeys.has(String(getOptionValueRef.current(x))));
            return missing.length ? [...missing, ...prev] : prev;
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isRemote, normalizedValue, discoveredMap]);

  const activeOptions = useMemo(() => {
    const base = isRemote ? remoteOptions : options;
    return filterOption ? base.filter(filterOption) : base;
  }, [isRemote, remoteOptions, options, filterOption]);

  const selectedOption = useMemo(() => {
    if (!normalizedValue) return null;
    const found =
      discoveredMap[normalizedValue] ||
      activeOptions.find((o) => String(getOptionValue(o)) === normalizedValue) ||
      null;
    if (found && filterOption && !filterOption(found)) return null;
    return found;
  }, [discoveredMap, activeOptions, normalizedValue, getOptionValue, filterOption]);

  useEffect(() => {
    const tId = setTimeout(() => {
      if (!normalizedValue) {
        if (lastSyncedKeyRef.current) {
          lastSyncedKeyRef.current = '';
          setInputValue('');
        }
        return;
      }
      if (selectedOption) {
        const syncKey = `${lang}:${normalizedValue}`;
        if (lastSyncedKeyRef.current !== syncKey || !open) {
          lastSyncedKeyRef.current = syncKey;
          setInputValue(getOptionLabelRef.current(selectedOption) || '');
        }
      }
    }, 0);
    return () => clearTimeout(tId);
  }, [selectedOption, normalizedValue, lang, open]);

  const isLoadingNow = Boolean(loading || remoteLoading);
  const effectiveShowMeta = showSearchMeta || (isRemote && Boolean(meta.source));

  const footerCtx = useMemo<DropdownFooterCtx>(
    () => ({
      loading: isLoadingNow,
      meta,
      showFooter: Boolean(effectiveShowMeta && meta.source),
      sourceText: meta.source
        ? `${resolveSourceLabel(meta.source, mt)}: ${formatGroupedCount(meta.cachedCount ?? activeOptions.length)}`
        : mt('sb_select_searching', 'در حال جستجو در دیتابیس...', 'Searching database...'),
      durationText: isLoadingNow
        ? mt('sb_select_searching', 'در حال جستجو در دیتابیس...', 'Searching database...')
        : meta.tookMs
          ? `${formatGroupedCount(meta.tookMs)} ms`
          : '',
      headerColumns: columns,
      showHeaders: showColumnHeaders,
    }),
    [isLoadingNow, meta, effectiveShowMeta, mt, activeOptions.length, columns, showColumnHeaders]
  );

  const selectedImg = selectedOption ? normalizeImageUrl(getOptionImage?.(selectedOption)) : undefined;
  const selectedKey = selectedOption ? String(getOptionValue(selectedOption)) : '';

  return (
    <Stack spacing={0.35} sx={[{ width: fullWidth ? '100%' : 'auto' }, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <MultiColumnFooterContext.Provider value={footerCtx}>
            <Autocomplete<T, false, boolean, false>
              open={open}
              onOpen={() => setOpen(true)}
              onClose={() => setOpen(false)}
              openOnFocus
              clearOnBlur={false}
              selectOnFocus={false}
              disableClearable={!allowEmpty}
              size={size}
              fullWidth={fullWidth}
              disabled={disabled}
              options={activeOptions as T[]}
              loading={isLoadingNow}
              loadingText={mt('sb_select_searching', 'در حال جستجو در دیتابیس...', 'Searching database...')}
              noOptionsText={noOptionsText || mt('sb_select_no_options', 'موردی یافت نشد', 'No options found')}
              value={selectedOption as any}
              inputValue={inputValue}
              getOptionLabel={(opt) => (opt ? getOptionLabel(opt) || '' : '')}
              isOptionEqualToValue={(a, b) => String(getOptionValue(a)) === String(getOptionValue(b))}
              filterOptions={
                isRemote
                  ? (opts) => opts
                  : (opts, state) => {
                      const tokens = normalizeLanguageSearchText(state.inputValue)
                        .split(/\s+/)
                        .filter(Boolean);
                      if (tokens.length === 0) return opts;
                      return opts.filter((opt) => {
                        const haystack = normalizeLanguageSearchText(
                          [getOptionLabel(opt), getOptionSearchText?.(opt), String(getOptionValue(opt))]
                            .filter(Boolean)
                            .join(' ')
                        );
                        return tokens.every((tok) => haystack.includes(tok));
                      });
                    }
              }
              slots={{ paper: StableMultiColumnPaper }}
              slotProps={{
                popper: {
                  placement: 'bottom-start',
                  sx: {
                    minWidth: menuMinWidth,
                    maxWidth: 'min(94vw, 720px)',
                  },
                },
                listbox: {
                  sx: { maxHeight: menuMaxHeight, p: 0 },
                },
              }}
              onInputChange={(_, newInput, reason) => {
                if (reason === 'input') {
                  setInputValue(newInput);
                  if (!open) setOpen(true);
                  if (isRemote) {
                    if (debounceRef.current) clearTimeout(debounceRef.current);
                    debounceRef.current = setTimeout(() => {
                      void runRemote(newInput, take);
                    }, debounceMs);
                  }
                } else if (reason === 'clear') {
                  lastSyncedKeyRef.current = '';
                  setInputValue('');
                  if (debounceRef.current) clearTimeout(debounceRef.current);
                  onChange('', null);
                  if (isRemote) void runRemote('', take);
                } else if (reason === 'reset' && selectedOption) {
                  setInputValue(getOptionLabel(selectedOption) || '');
                }
              }}
              onChange={(_, selected) => {
                if (!selected) {
                  lastSyncedKeyRef.current = '';
                  setInputValue('');
                  onChange('', null);
                  return;
                }
                const k = String(getOptionValue(selected) ?? '');
                if (k) {
                  setDiscoveredMap((prev) => ({ ...prev, [k]: selected }));
                  lastSyncedKeyRef.current = `${lang}:${k}`;
                }
                setInputValue(getOptionLabel(selected) || '');
                onChange(getOptionValue(selected), selected);
              }}
              renderOption={(props, opt) => {
                const { key, ...rest } = props;
                const optKey = String(getOptionValue(opt) ?? key);
                const isSelected = optKey === normalizedValue;
                const imgSrc = !failedImages[optKey] ? normalizeImageUrl(getOptionImage?.(opt)) : undefined;
                const hasImageSlot = Boolean(imgSrc || showImagePlaceholder);

                return (
                  <Box
                    component="li"
                    key={optKey}
                    {...rest}
                    sx={{
                      px: 1.5,
                      py: 0.85,
                      cursor: 'pointer',
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      '&:last-child': { borderBottom: 0 },
                      bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.08) : undefined,
                    }}
                  >
                    <Stack direction="row" spacing={1.25} sx={{ width: '100%', alignItems: 'center' }}>
                      {hasImageSlot && (
                        <Avatar
                          src={imgSrc}
                          variant={imageShape}
                          slotProps={{
                            img: {
                              onError: () =>
                                setFailedImages((prev) =>
                                  prev[optKey] ? prev : { ...prev, [optKey]: true }
                                ),
                            },
                          }}
                          sx={{
                            width: imageSize,
                            height: imageSize,
                            flexShrink: 0,
                            bgcolor: alpha(theme.palette.primary.main, 0.12),
                            color: 'primary.main',
                            fontSize: '0.85rem',
                            fontWeight: 700,
                            border: '1px solid',
                            borderColor: 'divider',
                          }}
                        >
                          {getImageFallbackText ? (
                            getImageFallbackText(opt)
                          ) : (
                            <PersonRoundedIcon fontSize="small" />
                          )}
                        </Avatar>
                      )}

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        {renderRow ? (
                          renderRow(opt, isSelected)
                        ) : columns && columns.length > 0 ? (
                          <Stack direction="row" spacing={1} sx={{ width: '100%', alignItems: 'center' }}>
                            {columns.map((col) => (
                              <Box
                                key={col.key}
                                sx={{
                                  width: col.width,
                                  minWidth: col.minWidth,
                                  flex: col.width ? undefined : col.flex ?? 1,
                                  textAlign: col.align || 'inherit',
                                  overflow: 'hidden',
                                }}
                              >
                                {col.render(opt)}
                              </Box>
                            ))}
                          </Stack>
                        ) : (
                          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                            {getOptionLabel(opt)}
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                  </Box>
                );
              }}
              renderInput={(params) => {
                const baseInput = params.slotProps?.input || {};
                return (
                  <TextField
                    {...params}
                    label={label}
                    placeholder={placeholder}
                    required={required}
                    error={error}
                    helperText={helperText}
                    onKeyDown={(e) => {
                      if (
                        enterToTab &&
                        !open &&
                        e.key === 'Enter' &&
                        !e.ctrlKey &&
                        !e.altKey
                      ) {
                        const target = e.target as HTMLElement | null;
                        const form = target?.closest('form');
                        const focusables = Array.from(
                          (form || document).querySelectorAll<HTMLElement>(
                            'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])'
                          )
                        ).filter((el) => el.tabIndex !== -1 && el.offsetParent !== null);
                        const idx = target ? focusables.indexOf(target) : -1;
                        if (idx >= 0 && idx + 1 < focusables.length) {
                          e.preventDefault();
                          focusables[idx + 1].focus();
                        }
                      }
                    }}
                    slotProps={{
                      ...params.slotProps,
                      input: {
                        ...baseInput,
                        sx: { cursor: 'pointer', ...(baseInput as any)?.sx },
                        startAdornment: (
                          <>
                            {selectedOption && selectedImg && !failedImages[selectedKey] ? (
                              <InputAdornment position="start" sx={{ mr: 0.5 }}>
                                <Avatar
                                  src={selectedImg}
                                  variant={imageShape}
                                  sx={{ width: 24, height: 24 }}
                                />
                              </InputAdornment>
                            ) : !selectedOption ? (
                              <InputAdornment position="start" sx={{ mr: 0 }}>
                                <SearchRoundedIcon fontSize="small" color="action" />
                              </InputAdornment>
                            ) : null}
                            {baseInput.startAdornment}
                          </>
                        ),
                        endAdornment: (
                          <>
                            {isLoadingNow ? <CircularProgress color="inherit" size={16} /> : null}
                            {baseInput.endAdornment}
                          </>
                        ),
                      },
                    }}
                  />
                );
              }}
            />
          </MultiColumnFooterContext.Provider>
        </Box>

        {effectiveShowMeta && (
          <>
            {searchTooltipTitle && (
              <Tooltip title={searchTooltipTitle} arrow>
                <IconButton size="small" color="info" tabIndex={-1}>
                  <InfoOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {isRemote && (
              <Tooltip
                title={mt(
                  'sb_citizen_load_more',
                  'جستجوی کامل‌تر (تا ۱۰۰ مورد)',
                  'Load more results (up to 100)'
                )}
                arrow
              >
                <IconButton
                  size="small"
                  onClick={() => void runRemote(lastQueryRef.current, loadMoreTake)}
                  disabled={isLoadingNow || disabled}
                  tabIndex={-1}
                >
                  <RefreshRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </>
        )}
      </Stack>

      {effectiveShowMeta && (meta.source || isLoadingNow) && (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', px: 0.5, minHeight: 20 }}>
          {meta.source && (
            <Chip
              size="small"
              variant="outlined"
              color={
                meta.source === 'redis'
                  ? 'success'
                  : meta.source === 'elasticsearch'
                    ? 'info'
                    : 'default'
              }
              label={`${resolveSourceLabel(meta.source, mt)}: ${formatGroupedCount(meta.cachedCount ?? activeOptions.length)}`}
              sx={{ height: 18, fontSize: '0.65rem' }}
            />
          )}
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
            {footerCtx.durationText}
          </Typography>
        </Stack>
      )}
    </Stack>
  );
}

export default SayyehBanMultiColumnSelect;
