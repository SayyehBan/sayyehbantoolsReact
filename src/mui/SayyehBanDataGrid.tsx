import React from 'react';
import {
  Box,
  Button,
  ButtonProps,
  Card,
  CardContent,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  SxProps,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Theme,
  Tooltip,
  Typography,
  alpha,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded';
import {
  ExcelExportColumn,
  exportRowsToExcel,
} from '../utilities/excelExport';
import { formatGroupedCount, useMuiTranslator } from './muiI18n';
import {
  SayyehBanPagination,
  SayyehBanPaginationProps,
} from './SayyehBanPagination';

export interface SayyehBanDataColumn<T = any> {
  key: string;
  header: React.ReactNode;
  /** Plain text header used for Excel export & mobile card labels (falls back to `header` if string). */
  exportHeader?: string;
  /** Custom cell renderer. */
  render?: (row: T, rowIndex: number) => React.ReactNode;
  /** Plain text extractor for Excel export (falls back to `row[key]`). */
  getExportValue?: (row: T, rowIndex: number) => string | number | boolean | null | undefined;
  align?: 'left' | 'center' | 'right';
  width?: number | string;
  minWidth?: number | string;
  /** Hide column cleanly without removing definition (also omitted from Excel export). */
  visible?: boolean;
  /** Set false for action/button columns so they aren't exported to Excel. */
  exportable?: boolean;
  /** Hide column inside mobile card view (e.g. secondary metadata). */
  hideOnMobile?: boolean;
}

export interface SayyehBanExcelExportButtonProps<T = any>
  extends Omit<ButtonProps, 'onClick'> {
  rows: readonly T[];
  columns: readonly ExcelExportColumn<T>[];
  fileName?: string;
  sheetName?: string;
  languageCode?: string;
}

/**
 * Reusable Excel export button that exports ONLY the currently displayed/visible rows (never all DB records).
 */
export function SayyehBanExcelExportButton<T = any>({
  rows,
  columns,
  fileName = 'displayed-records',
  sheetName = 'Sheet1',
  languageCode,
  disabled,
  size = 'small',
  variant = 'outlined',
  color = 'success',
  children,
  ...rest
}: SayyehBanExcelExportButtonProps<T>) {
  const theme = useTheme();
  const { isRtl: langIsRtl, mt } = useMuiTranslator(
    languageCode,
    theme.direction === 'rtl' ? 'rtl' : 'ltr'
  );
  const isRtl = theme.direction === 'rtl' || langIsRtl;
  const count = rows?.length || 0;

  return (
    <Tooltip
      title={mt(
        'sb_grid_export_excel',
        'خروجی اکسل (رکوردهای نمایش‌داده‌شده)',
        'Export Excel (Displayed Rows)'
      )}
    >
      <span>
        <Button
          size={size}
          variant={variant}
          color={color}
          disabled={Boolean(disabled || count === 0)}
          startIcon={<FileDownloadRoundedIcon />}
          onClick={() =>
            exportRowsToExcel({
              rows,
              columns,
              fileName,
              sheetName,
              isRtl,
            })
          }
          {...rest}
        >
          {children ||
            mt(
              'sb_grid_export_excel_count',
              'خروجی اکسل ({{count}} رکورد)',
              'Export Excel ({{count}} rows)',
              { count: formatGroupedCount(count) }
            )}
        </Button>
      </span>
    </Tooltip>
  );
}

export interface SayyehBanDataGridProps<T = any> {
  rows: readonly T[];
  columns: readonly SayyehBanDataColumn<T>[];
  getRowKey: (row: T, index: number) => string | number;
  loading?: boolean;
  emptyText?: string;
  /** Show row number column (1..N) like Windows DGV (default: false). */
  showRowNumbers?: boolean;
  /** Starting offset for row numbering across pages (default: 0). */
  rowNumberOffset?: number;
  /** Enable Excel export of the currently displayed `rows` (default: true). */
  enableExcelExport?: boolean;
  excelFileName?: string;
  excelSheetName?: string;
  /** Mobile display strategy: 'cards' stacks each row cleanly as a compact card; 'compact' keeps dense scrollable table. */
  mobileMode?: 'cards' | 'compact';
  /** Breakpoint below which mobile mode activates (default: 'md'). */
  mobileBreakpoint?: 'sm' | 'md';
  /** Optional header toolbar content rendered beside the Excel button. */
  toolbarActions?: React.ReactNode;
  /** Optional pagination props rendered below the grid using SayyehBanPagination. */
  pagination?: Omit<SayyehBanPaginationProps, 'languageCode'>;
  /** Optional row click handler. */
  onRowClick?: (row: T, index: number) => void;
  languageCode?: string;
  dense?: boolean;
  sx?: SxProps<Theme>;
}

/**
 * React / MUI equivalent of Windows `DGV.cs` + `DGVPagin.cs`.
 * - Responsive: shrinks cleanly into mobile cards/compact table on small screens
 * - Exports ONLY currently displayed rows to Excel (never all DB pages)
 * - Integrates seamlessly with `SayyehBanPagination`
 */
export function SayyehBanDataGrid<T = any>({
  rows = [],
  columns,
  getRowKey,
  loading = false,
  emptyText,
  showRowNumbers = false,
  rowNumberOffset = 0,
  enableExcelExport = true,
  excelFileName = 'records-page',
  excelSheetName = 'Sheet1',
  mobileMode = 'cards',
  mobileBreakpoint = 'md',
  toolbarActions,
  pagination,
  onRowClick,
  languageCode,
  dense = true,
  sx,
}: SayyehBanDataGridProps<T>) {
  const theme = useTheme();
  const { mt } = useMuiTranslator(
    languageCode,
    theme.direction === 'rtl' ? 'rtl' : 'ltr'
  );
  const isSmallScreen = useMediaQuery(theme.breakpoints.down(mobileBreakpoint));
  const isDark = theme.palette.mode === 'dark';

  const visibleColumns = React.useMemo(
    () => columns.filter((c) => c.visible !== false),
    [columns]
  );

  const excelColumns = React.useMemo<ExcelExportColumn<T>[]>(
    () =>
      visibleColumns
        .filter((c) => c.exportable !== false)
        .map((c) => ({
          key: c.key,
          header:
            c.exportHeader ||
            (typeof c.header === 'string' ? c.header : c.key),
          getValue: c.getExportValue
            ? c.getExportValue
            : (row) => (row as Record<string, any>)?.[c.key],
          visible: true,
          exportable: true,
        })),
    [visibleColumns]
  );

  const resolvedEmpty =
    emptyText ?? mt('sb_grid_no_rows', 'موردی برای نمایش وجود ندارد.', 'No records to display.');

  return (
    <Stack spacing={1.5} sx={sx}>
      {(enableExcelExport || toolbarActions) && (
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
          }}
        >
          <Box>{toolbarActions}</Box>
          {enableExcelExport && (
            <SayyehBanExcelExportButton
              rows={rows}
              columns={excelColumns}
              fileName={excelFileName}
              sheetName={excelSheetName}
              languageCode={languageCode}
            />
          )}
        </Stack>
      )}

      <Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: 2.5 }}>
        {loading && <LinearProgress sx={{ height: 3 }} />}

        {rows.length === 0 ? (
          <Box sx={{ py: 4, px: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              {resolvedEmpty}
            </Typography>
          </Box>
        ) : isSmallScreen && mobileMode === 'cards' ? (
            <Stack spacing={1.25} sx={{ p: { xs: 1, sm: 1.25 } }}>
            {rows.map((row, idx) => (
              <Card
                key={getRowKey(row, idx)}
                variant="outlined"
                onClick={onRowClick ? () => onRowClick(row, idx) : undefined}
                sx={{
                  borderRadius: 2,
                  overflow: 'hidden',
                  cursor: onRowClick ? 'pointer' : 'default',
                  bgcolor:
                    idx % 2 === 1
                      ? alpha(theme.palette.primary.main, isDark ? 0.05 : 0.025)
                      : 'background.paper',
                }}
              >
                <CardContent sx={{ p: { xs: 1, sm: 1.25 }, '&:last-child': { pb: { xs: 1, sm: 1.25 } } }}>
                  <Stack spacing={0.75} divider={<Divider flexItem />}>
                    {showRowNumbers && (
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          #
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>
                          {formatGroupedCount(rowNumberOffset + idx + 1)}
                        </Typography>
                      </Stack>
                    )}
                    {visibleColumns
                      .filter((c) => !c.hideOnMobile)
                      .map((col) => {
                        const cellVal = col.render
                          ? col.render(row, idx)
                          : String((row as Record<string, any>)?.[col.key] ?? '—');
                        return (
                          <Stack
                            key={col.key}
                            direction="row"
                            spacing={0.75}
                            useFlexGap
                            sx={{
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 0.75,
                              minWidth: 0,
                            }}
                          >
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ fontWeight: 700, minWidth: 0, maxWidth: '100%' }}
                            >
                              {col.header}
                            </Typography>
                            <Box
                              sx={{
                                textAlign: 'end',
                                minWidth: 0,
                                maxWidth: '100%',
                                overflowWrap: 'anywhere',
                                '& .MuiChip-root': { maxWidth: '100%' },
                                '& .MuiChip-label': {
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                },
                              }}
                            >
                              {typeof cellVal === 'string' || typeof cellVal === 'number' ? (
                                <Typography variant="body2" sx={{ fontSize: '0.82rem', overflowWrap: 'anywhere' }}>
                                  {cellVal}
                                </Typography>
                              ) : (
                                cellVal
                              )}
                            </Box>
                          </Stack>
                        );
                      })}
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        ) : (
          <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
            <Table size={dense || isSmallScreen ? 'small' : 'medium'}>
              <TableHead>
                <TableRow
                  sx={{
                    bgcolor: isDark
                      ? alpha(theme.palette.primary.main, 0.1)
                      : alpha(theme.palette.primary.main, 0.05),
                  }}
                >
                  {showRowNumbers && (
                    <TableCell align="center" sx={{ width: 48, fontWeight: 700 }}>
                      #
                    </TableCell>
                  )}
                  {visibleColumns.map((col) => (
                    <TableCell
                      key={col.key}
                      align={col.align || 'inherit'}
                      sx={{
                        fontWeight: 700,
                        width: col.width,
                        minWidth: col.minWidth,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {col.header}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row, idx) => (
                  <TableRow
                    key={getRowKey(row, idx)}
                    hover
                    onClick={onRowClick ? () => onRowClick(row, idx) : undefined}
                    sx={{
                      cursor: onRowClick ? 'pointer' : 'default',
                      bgcolor:
                        idx % 2 === 1
                          ? alpha(theme.palette.action.hover, 0.35)
                          : undefined,
                    }}
                  >
                    {showRowNumbers && (
                      <TableCell align="center" sx={{ fontWeight: 600 }}>
                        {formatGroupedCount(rowNumberOffset + idx + 1)}
                      </TableCell>
                    )}
                    {visibleColumns.map((col) => (
                      <TableCell
                        key={col.key}
                        align={col.align || 'inherit'}
                        sx={{
                          fontSize: isSmallScreen ? '0.78rem' : undefined,
                          py: isSmallScreen ? 0.65 : undefined,
                          px: isSmallScreen ? 1 : undefined,
                        }}
                      >
                        {col.render
                          ? col.render(row, idx)
                          : String((row as Record<string, any>)?.[col.key] ?? '—')}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {pagination && (
        <SayyehBanPagination
          {...pagination}
          languageCode={languageCode}
        />
      )}
    </Stack>
  );
}

export default SayyehBanDataGrid;
