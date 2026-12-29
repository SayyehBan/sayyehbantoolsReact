import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  IconButton,
  MenuItem,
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
import FirstPageRoundedIcon from '@mui/icons-material/FirstPageRounded';
import LastPageRoundedIcon from '@mui/icons-material/LastPageRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ShortcutRoundedIcon from '@mui/icons-material/ShortcutRounded';
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded';
import {
  DEFAULT_PAGE_SIZE_OPTIONS,
  buildPaginationTokens,
} from '../utilities/pager';
import { toEnglishDigits } from '../converters/stringExtensions';
import { warningMessage } from '../utilities/messages';
import {
  ExcelExportColumn,
  exportRowsToExcel,
} from '../utilities/excelExport';
import { formatGroupedCount, useMuiTranslator } from './muiI18n';
import { SayyehBanSmartTextBox } from './SayyehBanSmartTextBox';

export interface SayyehBanPaginationProps {
  /** Total number of matching records across all pages. */
  totalCount: number;
  /** Current page index (1-based by default; set `zeroBased` to true for 0-based). */
  page: number;
  /** Current page size (items per page). */
  pageSize: number;
  /** Callback when the user selects a new page. */
  onPageChange: (nextPage: number) => void;
  /** Callback when the user selects a new page size. */
  onPageSizeChange?: (nextPageSize: number) => void;
  /** Available page size options. Defaults to [10, 25, 50, 100, 150, 200]. */
  pageSizeOptions?: readonly number[];
  /** Maximum number of numeric page buttons shown at once. Defaults to 5. */
  maxVisibleButtons?: number;
  /** When true, `page` and `onPageChange` use 0-based page numbers. */
  zeroBased?: boolean;
  /** Label appended in default summary text (e.g. "کارت", "رکورد", "items"). */
  itemLabel?: string;
  /** Optional custom summary string overriding the default "نمایش X تا Y از Z ..." text. */
  summaryText?: string;
  /** Optional label for the page size dropdown. */
  pageSizeLabel?: string;
  /** Language hint ('fa', 'en', etc.) used for default labels when summaryText is omitted. */
  languageCode?: string;
  /** Optional explicit theme mode override ('day' | 'night' | 'light' | 'dark'). */
  themeMode?: 'day' | 'night' | 'light' | 'dark';
  /** Optional explicit accent color override (defaults to theme.palette.primary.main). */
  accentColor?: string;
  /** Disable all pagination controls (e.g. while loading). */
  disabled?: boolean;
  /** Hide the summary text if needed in compact spaces. */
  hideSummary?: boolean;
  /** Hide the page-size dropdown. */
  hidePageSize?: boolean;
  /** Hide the numeric Jump-to-Page control (shown by default when totalPages > 1). */
  hideJumpToPage?: boolean;
  /** Optional callback when user tries to jump outside [1, totalPages]. */
  onJumpOutOfRange?: (targetPage: number, totalPages: number) => void;
  /** Optional callback for exporting the currently displayed rows to Excel. */
  onExportExcel?: () => void;
  /** Optional declarative Excel export config (exports ONLY the passed displayed rows). */
  excelExport?: {
    rows: readonly any[];
    columns: readonly ExcelExportColumn[];
    fileName?: string;
    sheetName?: string;
  };
  /** Extra MUI sx styling applied to the outer Paper container. */
  sx?: SxProps<Theme>;
}

/**
 * Reusable theme-aware pill pagination bar matching SayyehBan's Workbench design.
 * Includes strict numeric-only Jump-to-Page input with range validation and optional displayed-rows Excel export.
 */
export const SayyehBanPagination: React.FC<SayyehBanPaginationProps> = ({
  totalCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  maxVisibleButtons = 5,
  zeroBased = false,
  itemLabel,
  summaryText,
  pageSizeLabel,
  languageCode,
  themeMode,
  accentColor,
  disabled = false,
  hideSummary = false,
  hidePageSize = false,
  hideJumpToPage = false,
  onJumpOutOfRange,
  onExportExcel,
  excelExport,
  sx,
}) => {
  const theme = useTheme();
  const { isRtl: langIsRtl, mt } = useMuiTranslator(
    languageCode,
    theme.direction === 'rtl' ? 'rtl' : 'ltr'
  );
  const isRtl = theme.direction === 'rtl' || langIsRtl;
  const isDark =
    themeMode === 'night' || themeMode === 'dark'
      ? true
      : themeMode === 'day' || themeMode === 'light'
        ? false
        : theme.palette.mode === 'dark';

  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const safeTotal = Math.max(0, Number(totalCount) || 0);
  const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize));
  const rawOneBased = zeroBased ? Number(page) + 1 : Number(page);
  const currentPage = Math.min(Math.max(1, rawOneBased || 1), totalPages);

  const [jumpInput, setJumpInput] = useState<string>('');
  const [jumpError, setJumpError] = useState<string | null>(null);

  useEffect(() => {
    setJumpError(null);
  }, [currentPage, totalPages]);

  const startItem = safeTotal === 0 ? 0 : (currentPage - 1) * safePageSize + 1;
  const endItem = Math.min(safeTotal, currentPage * safePageSize);

  const primary = accentColor || theme.palette.primary.main;
  const primaryContrast = theme.palette.primary.contrastText || '#FFFFFF';
  const surfaceBg = isDark
    ? alpha(theme.palette.background.paper, 0.94)
    : theme.palette.background.paper;
  const borderColor = theme.palette.divider;
  const mutedText = theme.palette.text.secondary;
  const primaryText = theme.palette.text.primary;

  const normalizedOptions = React.useMemo(() => {
    const set = new Set<number>(
      (pageSizeOptions && pageSizeOptions.length > 0
        ? pageSizeOptions
        : DEFAULT_PAGE_SIZE_OPTIONS
      ).map((n) => Math.max(1, Number(n)))
    );
    set.add(safePageSize);
    return Array.from(set).sort((a, b) => a - b);
  }, [pageSizeOptions, safePageSize]);

  const tokens = React.useMemo(
    () => buildPaginationTokens(totalPages, currentPage, maxVisibleButtons),
    [totalPages, currentPage, maxVisibleButtons]
  );

  const emitPage = (nextOneBased: number) => {
    const clamped = Math.min(Math.max(1, nextOneBased), totalPages);
    if (clamped === currentPage || disabled) return;
    onPageChange(zeroBased ? clamped - 1 : clamped);
  };

  const handleJumpSubmit = () => {
    if (disabled) return;
    const cleaned = toEnglishDigits(jumpInput).replace(/\D/g, '');
    if (!cleaned) {
      const msg = mt(
        'sb_pagination_jump_out_of_range',
        'امکان پرش به صفحه {{target}} وجود ندارد؛ محدوده مجاز بین ۱ تا {{totalPages}} است.',
        'Cannot jump to page {{target}}; valid range is 1 to {{totalPages}}.',
        {
          target: '0',
          totalPages: formatGroupedCount(totalPages),
        }
      );
      setJumpError(msg);
      warningMessage(msg);
      return;
    }

    const targetNum = Number(cleaned);
    if (!Number.isFinite(targetNum) || targetNum < 1 || targetNum > totalPages) {
      const msg = mt(
        'sb_pagination_jump_out_of_range',
        'امکان پرش به صفحه {{target}} وجود ندارد؛ محدوده مجاز بین ۱ تا {{totalPages}} است.',
        'Cannot jump to page {{target}}; valid range is 1 to {{totalPages}}.',
        {
          target: formatGroupedCount(Number.isFinite(targetNum) ? targetNum : cleaned),
          totalPages: formatGroupedCount(totalPages),
        }
      );
      setJumpError(msg);
      if (onJumpOutOfRange) {
        onJumpOutOfRange(targetNum, totalPages);
      } else {
        warningMessage(msg);
      }
      return;
    }

    setJumpError(null);
    setJumpInput('');
    if (targetNum !== currentPage) {
      emitPage(targetNum);
    }
  };

  const handleExcelClick = () => {
    if (onExportExcel) {
      onExportExcel();
      return;
    }
    if (excelExport) {
      exportRowsToExcel({
        rows: excelExport.rows,
        columns: excelExport.columns,
        fileName: excelExport.fileName || 'table-page-export',
        sheetName: excelExport.sheetName || 'Sheet1',
        isRtl,
      });
    }
  };

  const showExcelBtn =
    Boolean(onExportExcel) ||
    Boolean(excelExport && excelExport.rows && excelExport.rows.length > 0);

  const resolvedItemLabel =
    itemLabel ?? mt('sb_pagination_item_label', 'رکورد', 'items');
  const resolvedSummary =
    summaryText ??
    mt(
      'sb_pagination_summary',
      'نمایش {{start}} تا {{end}} از {{total}} {{label}}',
      'Showing {{start}}–{{end}} of {{total}} {{label}}',
      {
        start: formatGroupedCount(startItem),
        end: formatGroupedCount(endItem),
        total: formatGroupedCount(safeTotal),
        label: resolvedItemLabel,
      }
    );
  const resolvedPageSizeLabel =
    pageSizeLabel ?? mt('sb_pagination_per_page', 'تعداد در صفحه', 'Per page');

  const FirstIcon = isRtl ? LastPageRoundedIcon : FirstPageRoundedIcon;
  const LastIcon = isRtl ? FirstPageRoundedIcon : LastPageRoundedIcon;
  const PrevIcon = isRtl ? ChevronRightRoundedIcon : ChevronLeftRoundedIcon;
  const NextIcon = isRtl ? ChevronLeftRoundedIcon : ChevronRightRoundedIcon;

  const navBtnSx = {
    width: 34,
    height: 34,
    borderRadius: '50%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: primaryText,
    transition: 'background-color 0.18s ease, color 0.18s ease, transform 0.15s ease',
    '&:hover:not(:disabled)': {
      bgcolor: alpha(primary, isDark ? 0.18 : 0.1),
      color: primary,
    },
    '&:disabled': {
      opacity: 0.35,
      cursor: 'default',
    },
  };

  return (
    <Paper
      variant="outlined"
      sx={[
        {
          px: { xs: 1.5, sm: 2.25 },
          py: { xs: 1.25, sm: 1.05 },
          borderRadius: { xs: 3.5, lg: '999px' },
          bgcolor: surfaceBg,
          borderColor,
          boxShadow: isDark
            ? `0 8px 24px ${alpha('#020617', 0.4)}`
            : `0 4px 16px ${alpha('#0F172A', 0.06)}`,
          display: 'flex',
          flexDirection: { xs: 'column', lg: 'row' },
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.25,
          transition: 'background-color 0.25s ease, border-color 0.25s ease',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {/* Summary, Page Size & Optional Displayed-Rows Excel Export */}
      {(!hideSummary || (!hidePageSize && onPageSizeChange) || showExcelBtn) && (
        <Stack
          direction="row"
          spacing={1.25}
          useFlexGap
          sx={{
            alignItems: 'center',
            flexWrap: 'wrap',
            justifyContent: { xs: 'center', lg: 'flex-start' },
          }}
        >
          {!hideSummary && (
            <Typography
              variant="body2"
              sx={{
                color: mutedText,
                fontWeight: 500,
                whiteSpace: 'nowrap',
              }}
            >
              {resolvedSummary}
            </Typography>
          )}

          {!hidePageSize && onPageSizeChange && (
            <TextField
              select
              size="small"
              label={resolvedPageSizeLabel}
              value={safePageSize}
              disabled={disabled}
              onChange={(e) => {
                const next = Math.max(1, Number(e.target.value) || 10);
                onPageSizeChange(next);
              }}
              sx={{
                minWidth: 108,
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2.5,
                  bgcolor: isDark
                    ? alpha(theme.palette.common.white, 0.03)
                    : alpha(theme.palette.common.black, 0.02),
                },
              }}
            >
              {normalizedOptions.map((sz) => (
                <MenuItem key={sz} value={sz}>
                  {sz}
                </MenuItem>
              ))}
            </TextField>
          )}

          {showExcelBtn && (
            <Tooltip
              title={mt(
                'sb_grid_export_excel',
                'خروجی اکسل (رکوردهای نمایش‌داده‌شده)',
                'Export Excel (Displayed Rows)'
              )}
            >
              <IconButton
                size="small"
                color="success"
                disabled={disabled}
                onClick={handleExcelClick}
                sx={{
                  border: 1,
                  borderColor: alpha(theme.palette.success.main, 0.4),
                  borderRadius: 2,
                }}
              >
                <FileDownloadRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      )}

      {/* Page Buttons + Strict Numeric Jump-to-Page */}
      <Stack
        direction="row"
        spacing={0.75}
        useFlexGap
        sx={{
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        <Stack
          direction="row"
          spacing={0.35}
          sx={{
            alignItems: 'center',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <ButtonBase
            aria-label={mt('sb_pagination_first', 'صفحه اول', 'First page')}
            disabled={disabled || currentPage <= 1}
            onClick={() => emitPage(1)}
            sx={navBtnSx}
          >
            <FirstIcon fontSize="small" />
          </ButtonBase>

          <ButtonBase
            aria-label={mt('sb_pagination_prev', 'صفحه قبل', 'Previous page')}
            disabled={disabled || currentPage <= 1}
            onClick={() => emitPage(currentPage - 1)}
            sx={navBtnSx}
          >
            <PrevIcon fontSize="small" />
          </ButtonBase>

          {tokens.map((token) => {
            if (token === 'ellipsis-start' || token === 'ellipsis-end') {
              return (
                <Box
                  key={token}
                  component="span"
                  sx={{
                    px: 0.6,
                    color: mutedText,
                    userSelect: 'none',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                  }}
                >
                  ...
                </Box>
              );
            }

            const isActive = token === currentPage;
            return (
              <ButtonBase
                key={token}
                disabled={disabled}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => emitPage(token)}
                sx={{
                  minWidth: 34,
                  height: 34,
                  px: 1,
                  borderRadius: '50%',
                  fontSize: '0.85rem',
                  fontWeight: isActive ? 700 : 500,
                  bgcolor: isActive ? primary : 'transparent',
                  color: isActive ? primaryContrast : primaryText,
                  boxShadow: isActive
                    ? `0 4px 12px ${alpha(primary, 0.42)}`
                    : 'none',
                  transition:
                    'background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease',
                  '&:hover': {
                    bgcolor: isActive
                      ? primary
                      : alpha(primary, isDark ? 0.18 : 0.1),
                  },
                }}
              >
                {token}
              </ButtonBase>
            );
          })}

          <ButtonBase
            aria-label={mt('sb_pagination_next', 'صفحه بعد', 'Next page')}
            disabled={disabled || currentPage >= totalPages}
            onClick={() => emitPage(currentPage + 1)}
            sx={navBtnSx}
          >
            <NextIcon fontSize="small" />
          </ButtonBase>

          <ButtonBase
            aria-label={mt('sb_pagination_last', 'صفحه آخر', 'Last page')}
            disabled={disabled || currentPage >= totalPages}
            onClick={() => emitPage(totalPages)}
            sx={navBtnSx}
          >
            <LastIcon fontSize="small" />
          </ButtonBase>
        </Stack>

        {!hideJumpToPage && totalPages > 1 && (
          <Tooltip
            open={Boolean(jumpError)}
            title={jumpError || ''}
            arrow
            placement="top"
          >
            <Stack
              direction="row"
              spacing={0.5}
              sx={{
                alignItems: 'center',
                px: 1,
                py: 0.35,
                borderRadius: 999,
                border: 1,
                borderColor: jumpError ? 'error.main' : borderColor,
                bgcolor: isDark
                  ? alpha(theme.palette.common.white, 0.03)
                  : alpha(theme.palette.common.black, 0.02),
              }}
            >
              <Typography
                variant="caption"
                sx={{ color: mutedText, whiteSpace: 'nowrap', fontWeight: 600 }}
              >
                {mt('sb_pagination_jump_label', 'پرش به صفحه', 'Go to')}
              </Typography>
              <SayyehBanSmartTextBox
                inputType="Numeric"
                languageCode={languageCode}
                size="small"
                disabled={disabled}
                value={jumpInput}
                maxLength={Math.max(2, String(totalPages).length + 1)}
                placeholder={`1..${formatGroupedCount(totalPages)}`}
                error={Boolean(jumpError)}
                onSmartChange={(val) => {
                  setJumpInput(val);
                  if (jumpError) setJumpError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleJumpSubmit();
                  }
                }}
                sx={{
                  width: { xs: 78, sm: 92 },
                  '& .MuiOutlinedInput-root': {
                    height: 28,
                    borderRadius: 999,
                    fontSize: '0.8rem',
                    px: 0.75,
                  },
                  '& .MuiOutlinedInput-input': {
                    py: 0.25,
                    px: 0.5,
                    textAlign: 'center',
                  },
                }}
              />
              <Typography
                variant="caption"
                sx={{ color: mutedText, whiteSpace: 'nowrap' }}
              >
                / {formatGroupedCount(totalPages)}
              </Typography>
              <Button
                size="small"
                variant="contained"
                disabled={disabled}
                onClick={handleJumpSubmit}
                endIcon={<ShortcutRoundedIcon sx={{ fontSize: 15 }} />}
                sx={{
                  minWidth: 0,
                  height: 26,
                  px: 1.15,
                  borderRadius: 999,
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                {mt('sb_pagination_jump_btn', 'برو', 'Go')}
              </Button>
            </Stack>
          </Tooltip>
        )}
      </Stack>
    </Paper>
  );
};

export default SayyehBanPagination;
