import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import PersonPinCircleRoundedIcon from '@mui/icons-material/PersonPinCircleRounded';
import TableChartRoundedIcon from '@mui/icons-material/TableChartRounded';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '../utilities/pager';
import {
  formatDateTime,
  formatUtcIso,
  getLanguageTimeZone,
} from '../dateTime/localeDateTime';
import {
  fetchEntityHistoryByIpSummary,
  fetchEntityHistoryPaged,
  getApprovalStatusMeta,
  setEntityHistoryApproval,
} from '../audit/auditClient';
import {
  AuditClientConfig,
  EntityHistoryEndpointsConfig,
  EntityHistoryIpSummaryResponse,
  EntityHistoryItem,
  EntityHistoryPagedResult,
} from '../audit/types';
import { MONO_FONT } from './theme';
import { SayyehBanPagination } from './SayyehBanPagination';
import { SayyehBanSelect } from './SayyehBanSelect';
import { renderCountryFlagBadge, requestIpApi } from './ipApiClient';
import { useMuiTranslator } from './muiI18n';
import { errorMessage, successMessage } from '../utilities/messages';
import { resolveBackendMessage } from '../i18n/backendMessageLocalizer';
import { localizeAuditText } from '../audit/auditTextLocalizer';

export interface HistoryTableOption {
  value: string;
  label: string;
}

export interface EntityHistoryViewerProps {
  /** Base URL for the backend service hosting EntityHistory endpoints. */
  apiBaseUrl?: string | (() => string);
  /** Optional custom endpoints override (defaults to api/EntityHistory/*). */
  endpoints?: EntityHistoryEndpointsConfig;
  /** Optional IP microservice base URL (e.g. "/ip/api/v1") to enrich IP geolocation & risk in the IP modal. */
  ipApiBaseUrl?: string;
  /** Available *History tables to filter (e.g. LanguagesCodeHistory, TranslationHistory, ChequeHistory). */
  historyTables?: HistoryTableOption[];
  /** Default selected history table ('all' by default). */
  defaultHistoryTable?: string;
  /** Optional JWT token or resolver. */
  token?: string | (() => string | null | undefined);
  /** Optional extra HTTP headers. */
  headers?: Record<string, string>;
  /** Custom fetch function. */
  fetcher?: typeof fetch;
  /** Current actor username (used when approving/rejecting records). */
  actorUserName?: string | null;
  /** Optional language code ('fa' | 'en' | ...). */
  languageCode?: string;
  /** Custom header title. */
  title?: string;
  /** Allow approving or rejecting pending history records (default: true). */
  allowApproval?: boolean;
  /** Initial page size (default: 15). */
  initialPageSize?: number;
  /** Page size options. */
  pageSizeOptions?: readonly number[];
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Reusable Table-Based Entity History Viewer (matching DBStore's <Entity>History pattern without CDC).
 * Shows real field diffs ("قبلی ← جدید"), person + IP details, Approval workflow ("با تأییدیه"),
 * and UTC timestamps converted to the active site language's country timezone.
 */
export const EntityHistoryViewer: React.FC<EntityHistoryViewerProps> = ({
  apiBaseUrl = '',
  endpoints,
  ipApiBaseUrl,
  historyTables = [],
  defaultHistoryTable = 'all',
  token,
  headers,
  fetcher,
  actorUserName,
  languageCode,
  title,
  allowApproval = true,
  initialPageSize = 15,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onError,
}) => {
  const theme = useTheme();
  const { lang, mt } = useMuiTranslator(
    languageCode,
    theme.direction === 'rtl' ? 'rtl' : 'ltr'
  );

  const clientCfg: AuditClientConfig & { historyEndpoints?: EntityHistoryEndpointsConfig } = {
    apiBaseUrl,
    historyEndpoints: endpoints,
    token,
    headers,
    fetcher,
    getActor: () => (actorUserName ? { userName: actorUserName } : null),
    getLanguageCode: () => lang,
  };

  const [paged, setPaged] = useState<EntityHistoryPagedResult>({
    pageNumber: 1,
    pageSize: initialPageSize,
    totalCount: 0,
    items: [],
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [selectedTable, setSelectedTable] = useState(defaultHistoryTable);
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [ipFilter, setIpFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailItem, setDetailItem] = useState<EntityHistoryItem | null>(null);
  const [approvalTarget, setApprovalTarget] = useState<{ item: EntityHistoryItem; approve: boolean } | null>(null);
  const [approvalNote, setApprovalNote] = useState('');
  const [submittingApproval, setSubmittingApproval] = useState(false);

  const [ipSummaryTarget, setIpSummaryTarget] = useState<string | null>(null);
  const [ipSummaryData, setIpSummaryData] = useState<EntityHistoryIpSummaryResponse | null>(null);
  const [ipGeoDetail, setIpGeoDetail] = useState<any | null>(null);
  const [ipSummaryLoading, setIpSummaryLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchEntityHistoryPaged(clientCfg, {
        historyTable: selectedTable === 'all' ? undefined : selectedTable,
        approvalFilter,
        clientIp: ipFilter.trim() || undefined,
        search: debouncedSearch || undefined,
        pageNumber: page,
        pageSize,
      });
      setPaged(res || { pageNumber: page, pageSize, totalCount: 0, items: [] });
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load entity history');
      setErrorMsg(e.message);
      onError?.(e);
    } finally {
      setLoading(false);
    }
  }, [
    typeof apiBaseUrl === 'function' ? apiBaseUrl() : apiBaseUrl,
    typeof token === 'function' ? token() : token,
    selectedTable,
    approvalFilter,
    ipFilter,
    debouncedSearch,
    page,
    pageSize,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConfirmApproval = async () => {
    if (!approvalTarget) return;
    setSubmittingApproval(true);
    try {
      const res = await setEntityHistoryApproval(clientCfg, {
        historyTable: approvalTarget.item.historyTable,
        historyId: approvalTarget.item.historyId,
        isApproved: approvalTarget.approve,
        approvedBy: actorUserName || undefined,
        approvalNote: approvalNote.trim() || undefined,
      });
      const fallbackText = approvalTarget.approve
        ? mt('sb_audit_approved_ok', 'سابقه با موفقیت تأیید شد.', 'History record approved.')
        : mt('sb_audit_rejected_ok', 'سابقه رد شد.', 'History record rejected.');
      successMessage(
        resolveBackendMessage(res?.message?.message, {
          languageCode: lang,
          fallback: fallbackText,
        }) || fallbackText
      );
      setApprovalTarget(null);
      await loadData();
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to update approval');
      errorMessage(e.message);
      onError?.(e);
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleOpenIpSummary = async (clientIp: string) => {
    setIpSummaryTarget(clientIp);
    setIpSummaryData(null);
    setIpGeoDetail(null);
    setIpSummaryLoading(true);
    try {
      const resolvedToken = typeof token === 'function' ? token() : token;
      const [histRes, geoRes] = await Promise.all([
        fetchEntityHistoryByIpSummary(clientCfg, clientIp),
        ipApiBaseUrl
          ? requestIpApi<any>(
              { apiBaseUrl: ipApiBaseUrl, token: resolvedToken || undefined, headers, fetcher },
              '/SiteVisits/GetVisitorDetail',
              { query: { publicIp: clientIp } }
            ).catch(() => null)
          : Promise.resolve(null),
      ]);
      setIpSummaryData(histRes);
      setIpGeoDetail(geoRes);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load IP history');
      errorMessage(e.message);
      onError?.(e);
    } finally {
      setIpSummaryLoading(false);
    }
  };

  const renderDateTimeCell = (utcVal?: string | null) => {
    if (!utcVal) return '—';
    const utcIso = formatUtcIso(utcVal);
    const tz = getLanguageTimeZone(lang);
    return (
      <Tooltip title={utcIso ? `UTC: ${utcIso} · ${tz}` : tz}>
        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
          {formatDateTime(utcVal, lang)}
        </Typography>
      </Tooltip>
    );
  };

  const renderApprovalChip = (status: number) => {
    const key = getApprovalStatusMeta(status);
    if (key === 'approved') {
      return (
        <Chip
          size="small"
          color="success"
          icon={<CheckCircleRoundedIcon />}
          label={mt('sb_audit_status_approved', 'تأیید شده', 'Approved')}
        />
      );
    }
    if (key === 'rejected') {
      return (
        <Chip
          size="small"
          color="error"
          icon={<CancelRoundedIcon />}
          label={mt('sb_audit_status_rejected', 'رد شده', 'Rejected')}
        />
      );
    }
    return (
      <Chip
        size="small"
        color="warning"
        label={mt('sb_audit_status_pending', 'در انتظار تأیید', 'Pending')}
      />
    );
  };

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' } }}
      >
        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <HistoryRoundedIcon color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              {title || mt('sb_history_title', 'سابقه تغییرات جداول (الگوی *History مقاوم در برابر تغییر ساختار)', 'Entity History Tables (*History)')}
            </Typography>
            <Chip
              size="small"
              color="secondary"
              variant="outlined"
              icon={<TableChartRoundedIcon />}
              label={selectedTable === 'all' ? mt('sb_history_all_tables', 'همه جداول سابقه', 'All History Tables') : selectedTable}
            />
          </Stack>
        </Box>

        <Button
          size="small"
          variant="contained"
          startIcon={<RefreshRoundedIcon />}
          disabled={loading}
          onClick={loadData}
        >
          {mt('sb_visits_refresh', 'بروزرسانی', 'Refresh')}
        </Button>
      </Stack>

      {errorMsg && <Alert severity="error">{errorMsg}</Alert>}
      {loading && <LinearProgress sx={{ borderRadius: 2 }} />}

      <Card variant="outlined">
        <CardContent>
          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                size="small"
                placeholder={mt('sb_audit_search_placeholder', 'جستجو بر اساس IP، کاربر، کلید، موجودیت یا شرح...', 'Search IP, actor, entity, diff...')}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 3 }}>
              <SayyehBanSelect<HistoryTableOption>
                label={mt('sb_history_table_select', 'جدول سابقه (*History)', 'History Table')}
                value={selectedTable === 'all' ? '' : selectedTable}
                languageCode={lang}
                allowEmpty
                emptyLabel={mt('sb_history_all_tables', 'همه جداول سابقه', 'All History Tables')}
                options={historyTables}
                getOptionValue={(o) => o.value}
                getOptionLabel={(o) => o.label || o.value}
                getOptionSearchText={(o) => `${o.value} ${o.label}`}
                onChange={(v) => {
                  setSelectedTable(v ? String(v) : 'all');
                  setPage(1);
                }}
              />
            </Grid>
            <Grid size={{ xs: 6, md: 2.5 }}>
              <TextField
                fullWidth
                size="small"
                label={mt('sb_audit_filter_ip', 'فیلتر IP دقیق', 'Filter IP')}
                value={ipFilter}
                onChange={(e) => {
                  setIpFilter(e.target.value);
                  setPage(1);
                }}
                sx={{ direction: 'ltr' }}
              />
            </Grid>
            <Grid size={{ xs: 6, md: 2.5 }}>
              <SayyehBanSelect
                label={mt('sb_audit_filter_approval', 'وضعیت تأیید', 'Approval Status')}
                value={approvalFilter === 'all' ? '' : approvalFilter}
                languageCode={lang}
                searchable={false}
                allowEmpty
                emptyLabel={mt('sb_audit_filter_all', 'همه', 'All')}
                options={[
                  { value: 'pending', label: mt('sb_audit_status_pending', 'در انتظار تأیید', 'Pending') },
                  { value: 'approved', label: mt('sb_audit_status_approved', 'تأیید شده', 'Approved') },
                  { value: 'rejected', label: mt('sb_audit_status_rejected', 'رد شده', 'Rejected') },
                ]}
                onChange={(v) => {
                  setApprovalFilter((v ? String(v) : 'all') as any);
                  setPage(1);
                }}
              />
            </Grid>
          </Grid>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{mt('sb_history_col_table', 'جدول / رکورد', 'Table / Record')}</TableCell>
                  <TableCell>{mt('sb_audit_col_person_ip', 'شخص و آدرس IP', 'Person & IP')}</TableCell>
                  <TableCell>{mt('sb_history_col_diff', 'عملیات و تغییرات (قبلی ← جدید)', 'Action & Changes')}</TableCell>
                  <TableCell>{mt('sb_audit_col_time', 'تاریخ و زمان', 'Date & Time')}</TableCell>
                  <TableCell>{mt('sb_audit_col_approval', 'تأییدیه', 'Approval')}</TableCell>
                  <TableCell align="center">{mt('sb_audit_col_actions', 'عملیات', 'Actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paged.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        {mt('sb_audit_empty', 'هنوز سابقه عملیات مهمی ثبت نشده است.', 'No history records found.')}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paged.items.map((row) => (
                    <TableRow key={`${row.historyTable}-${row.historyId}`} hover>
                      <TableCell>
                        <Stack spacing={0.35} sx={{ alignItems: 'flex-start' }}>
                          <Chip size="small" color="secondary" variant="outlined" label={row.historyTable} />
                          <Typography variant="caption" sx={{ fontFamily: MONO_FONT, fontWeight: 700 }}>
                            {row.entityKey} #{row.entityId}
                          </Typography>
                          {(row.languageCode || row.serviceCode) && (
                            <Typography variant="caption" color="text.secondary">
                              {[row.languageCode, row.serviceCode].filter(Boolean).join(' · ')}
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Stack spacing={0.25}>
                          <Button
                            size="small"
                            variant="text"
                            startIcon={<PersonPinCircleRoundedIcon fontSize="small" />}
                            onClick={() => handleOpenIpSummary(row.clientIp)}
                            sx={{
                              fontFamily: MONO_FONT,
                              fontWeight: 700,
                              p: 0,
                              minWidth: 0,
                              justifyContent: 'flex-start',
                              textTransform: 'none',
                            }}
                          >
                            {row.clientIp}
                          </Button>
                          <Typography variant="caption" sx={{ fontWeight: 600 }}>
                            {row.actorUserName || row.actorUserId || 'Guest'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {[row.browser, row.os, row.deviceType].filter(Boolean).join(' · ') || 'Web'}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 340 }}>
                        <Chip size="small" color="primary" variant="outlined" label={row.actionType} sx={{ mb: 0.5 }} />
                        <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                          {localizeAuditText(row.changesDescription, { mt, languageCode })}
                        </Typography>
                      </TableCell>
                      <TableCell>{renderDateTimeCell(row.actionDateUtc)}</TableCell>
                      <TableCell>
                        <Stack spacing={0.35} sx={{ alignItems: 'flex-start' }}>
                          {renderApprovalChip(row.approvalStatus)}
                          {row.approvedBy && (
                            <Typography variant="caption" color="text.secondary">
                              {row.approvedBy} ({row.approvedByIp || '—'})
                            </Typography>
                          )}
                          {row.approvedAtUtc && renderDateTimeCell(row.approvedAtUtc)}
                        </Stack>
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'center' }}>
                          <Tooltip title={mt('sb_audit_inspect', 'جزئیات کامل', 'Details')}>
                            <IconButton size="small" color="primary" onClick={() => setDetailItem(row)}>
                              <VisibilityRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {allowApproval && row.approvalStatus !== 1 && (
                            <Tooltip title={mt('sb_audit_approve_btn', 'تأیید', 'Approve')}>
                              <IconButton
                                size="small"
                                color="success"
                                onClick={() => {
                                  setApprovalTarget({ item: row, approve: true });
                                  setApprovalNote('');
                                }}
                              >
                                <CheckCircleRoundedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {allowApproval && row.approvalStatus !== 2 && (
                            <Tooltip title={mt('sb_audit_reject_btn', 'رد', 'Reject')}>
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => {
                                  setApprovalTarget({ item: row, approve: false });
                                  setApprovalNote('');
                                }}
                              >
                                <CancelRoundedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ mt: 2 }}>
            <SayyehBanPagination
              totalCount={paged.totalCount}
              page={page}
              pageSize={pageSize}
              pageSizeOptions={pageSizeOptions}
              onPageChange={setPage}
              onPageSizeChange={(n) => {
                setPageSize(n);
                setPage(1);
              }}
              languageCode={lang}
              disabled={loading}
            />
          </Box>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={Boolean(detailItem)} onClose={() => setDetailItem(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          {detailItem?.historyTable} #{detailItem?.historyId}
        </DialogTitle>
        <DialogContent dividers>
          {detailItem && (
            <Stack spacing={2}>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">IP & Actor</Typography>
                  <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 700 }}>
                    {detailItem.clientIp} · {detailItem.actorUserName || detailItem.actorUserId || 'Guest'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">{mt('sb_audit_col_time', 'تاریخ و زمان', 'Date & Time')}</Typography>
                  <Box>{renderDateTimeCell(detailItem.actionDateUtc)}</Box>
                </Grid>
              </Grid>

              <Alert severity="info">{localizeAuditText(detailItem.changesDescription, { mt, languageCode })}</Alert>

              {detailItem.approvalNote && (
                <Alert severity={detailItem.isApproved ? 'success' : 'warning'}>
                  {detailItem.approvalNote}
                </Alert>
              )}

              {detailItem.snapshotJson && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Snapshot JSON</Typography>
                  <Box
                    component="pre"
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: alpha(theme.palette.primary.main, 0.06),
                      overflow: 'auto',
                      fontSize: 12,
                      fontFamily: MONO_FONT,
                    }}
                  >
                    {detailItem.snapshotJson}
                  </Box>
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailItem(null)}>{mt('sb_common_close', 'بستن', 'Close')}</Button>
        </DialogActions>
      </Dialog>

      {/* Approve / Reject Dialog */}
      <Dialog open={Boolean(approvalTarget)} onClose={() => setApprovalTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {approvalTarget?.approve
            ? mt('sb_audit_approve_btn', 'تأیید سابقه', 'Approve History')
            : mt('sb_audit_reject_btn', 'رد سابقه', 'Reject History')}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <Chip size="small" label={`${approvalTarget?.item.historyTable} #${approvalTarget?.item.historyId}`} />
            <Typography variant="body2">{localizeAuditText(approvalTarget?.item.changesDescription, { mt, languageCode })}</Typography>
            <TextField
              size="small"
              fullWidth
              multiline
              minRows={2}
              label={mt('sb_audit_approval_note', 'یادداشت تأیید/رد (اختیاری)', 'Approval Note (optional)')}
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApprovalTarget(null)}>{mt('sb_common_cancel', 'انصراف', 'Cancel')}</Button>
          <Button
            variant="contained"
            color={approvalTarget?.approve ? 'success' : 'error'}
            disabled={submittingApproval}
            onClick={handleConfirmApproval}
          >
            {approvalTarget?.approve
              ? mt('sb_audit_approve_btn', 'تأیید', 'Approve')
              : mt('sb_audit_reject_btn', 'رد', 'Reject')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* IP Person Summary Dialog */}
      <Dialog open={Boolean(ipSummaryTarget)} onClose={() => setIpSummaryTarget(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            {renderCountryFlagBadge(ipGeoDetail?.summary?.countryCode, ipGeoDetail?.summary?.country, 'md')}
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {mt('sb_audit_ip_summary_title', 'سوابق مهم شخص برحسب IP:', 'History by IP:')}{' '}
              <Box component="span" sx={{ fontFamily: MONO_FONT }}>{ipSummaryTarget}</Box>
            </Typography>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          {ipSummaryLoading && <LinearProgress sx={{ mb: 2 }} />}
          {ipSummaryData && (
            <Stack spacing={2}>
              <Grid container spacing={1.5}>
                {[
                  { label: mt('sb_audit_metric_total', 'کل تغییرات', 'Total'), val: ipSummaryData.summary.totalActions },
                  { label: mt('sb_audit_status_pending', 'در انتظار', 'Pending'), val: ipSummaryData.summary.pendingCount },
                  { label: mt('sb_audit_status_approved', 'تأیید شده', 'Approved'), val: ipSummaryData.summary.approvedCount },
                  { label: mt('sb_audit_status_rejected', 'رد شده', 'Rejected'), val: ipSummaryData.summary.rejectedCount },
                ].map((m) => (
                  <Grid key={m.label} size={{ xs: 6, sm: 3 }}>
                    <Card variant="outlined">
                      <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
                        <Typography variant="caption" color="text.secondary">{m.label}</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>{m.val}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>

              {ipGeoDetail?.summary && (
                <Alert severity="info">
                  {[
                    ipGeoDetail.summary.countryFaName || ipGeoDetail.summary.country,
                    ipGeoDetail.summary.city,
                    ipGeoDetail.summary.isp,
                    `Risk: ${ipGeoDetail.summary.riskLevel || 'Clean'}`,
                  ].filter(Boolean).join(' · ')}
                </Alert>
              )}

              <Divider />

              <Stack spacing={0.75} sx={{ maxHeight: 280, overflowY: 'auto' }}>
                {ipSummaryData.recentActions.map((ev) => (
                  <Stack
                    key={`${ev.historyTable}-${ev.historyId}`}
                    direction="row"
                    spacing={1}
                    sx={{
                      p: 1,
                      borderRadius: 2,
                      bgcolor: alpha(theme.palette.primary.main, 0.05),
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                        [{ev.historyTable}] {ev.entityKey}: {localizeAuditText(ev.changesDescription, { mt, languageCode })}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {ev.actorUserName || 'Guest'} · {ev.browser || 'Web'} ({ev.os || 'OS'})
                      </Typography>
                    </Box>
                    <Stack spacing={0.25} sx={{ alignItems: 'flex-end', flexShrink: 0 }}>
                      {renderApprovalChip(ev.approvalStatus)}
                      {renderDateTimeCell(ev.actionDateUtc)}
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIpSummaryTarget(null)}>{mt('sb_common_close', 'بستن', 'Close')}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};

export default EntityHistoryViewer;
