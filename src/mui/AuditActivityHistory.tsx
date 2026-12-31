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
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '../utilities/pager';
import {
  formatDateTime,
  formatUtcIso,
  getLanguageTimeZone,
} from '../dateTime/localeDateTime';
import {
  fetchAuditByIpSummary,
  fetchAuditLogsPaged,
  getApprovalStatusMeta,
  setAuditLogApproval,
} from '../audit/auditClient';
import {
  AuditClientConfig,
  AuditEndpointsConfig,
  AuditImportanceLevel,
  AuditLogIpSummaryResponse,
  AuditLogItem,
  AuditLogPagedResult,
} from '../audit/types';
import { MONO_FONT } from './theme';
import { SayyehBanPagination } from './SayyehBanPagination';
import { SayyehBanSelect } from './SayyehBanSelect';
import { SayyehBanSmartTextBox } from './SayyehBanSmartTextBox';
import { renderCountryFlagBadge, requestIpApi } from './ipApiClient';
import { useMuiTranslator } from './muiI18n';
import { errorMessage, successMessage } from '../utilities/messages';
import { resolveBackendMessage } from '../i18n/backendMessageLocalizer';
import { localizeAuditText } from '../audit/auditTextLocalizer';

export interface AuditActivityHistoryProps {
  /** Base URL for the backend service hosting AuditLogs endpoints (e.g. Language API base URL). */
  apiBaseUrl?: string | (() => string);
  /** Optional custom endpoints override. */
  endpoints?: AuditEndpointsConfig;
  /** Optional IP microservice base URL (e.g. "/ip/api/v1") to enrich IP geolocation & risk in the IP modal. */
  ipApiBaseUrl?: string;
  /** Optional service filter (e.g. "API_Language", "react-api-language", or empty for all). */
  serviceCode?: string;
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
  /** Allow approving or rejecting pending audit logs (default: true). */
  allowApproval?: boolean;
  /** Initial page size (default: 15). */
  initialPageSize?: number;
  /** Page size options. */
  pageSizeOptions?: readonly number[];
  /** Optional error callback. */
  onError?: (error: Error) => void;
  /** Optional callback invoked after an audit item is approved or rejected. */
  onApprovalChanged?: (item: AuditLogItem) => void;
}

/**
 * Reusable Important-Action Audit History component keyed by Person + IP with Approval workflow ("سابقه با تاییده").
 * All timestamps are stored as UTC and automatically formatted into the active language's country timezone & calendar.
 */
export const AuditActivityHistory: React.FC<AuditActivityHistoryProps> = ({
  apiBaseUrl = '',
  endpoints,
  ipApiBaseUrl,
  serviceCode,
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
  onApprovalChanged,
}) => {
  const theme = useTheme();
  const { lang, mt } = useMuiTranslator(
    languageCode,
    theme.direction === 'rtl' ? 'rtl' : 'ltr'
  );

  const auditConfig: AuditClientConfig = {
    apiBaseUrl,
    endpoints,
    serviceCode,
    token,
    headers,
    fetcher,
    getActor: () => (actorUserName ? { userName: actorUserName } : null),
    getLanguageCode: () => lang,
  };

  const [paged, setPaged] = useState<AuditLogPagedResult>({
    pageNumber: 1,
    pageSize: initialPageSize,
    totalCount: 0,
    items: [],
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [importanceFilter, setImportanceFilter] = useState<string>('all');
  const [ipFilter, setIpFilter] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Detail modal
  const [detailItem, setDetailItem] = useState<AuditLogItem | null>(null);

  // Approval confirmation modal
  const [approvalTarget, setApprovalTarget] = useState<{
    item: AuditLogItem;
    approve: boolean;
  } | null>(null);
  const [approvalNote, setApprovalNote] = useState('');
  const [submittingApproval, setSubmittingApproval] = useState(false);

  // IP person summary modal
  const [ipSummaryTarget, setIpSummaryTarget] = useState<string | null>(null);
  const [ipSummaryData, setIpSummaryData] = useState<AuditLogIpSummaryResponse | null>(null);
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
      const res = await fetchAuditLogsPaged(auditConfig, {
        serviceCode: serviceCode || undefined,
        approvalFilter,
        importance: importanceFilter === 'all' ? undefined : Number(importanceFilter),
        clientIp: ipFilter.trim() || undefined,
        search: debouncedSearch || undefined,
        pageNumber: page,
        pageSize,
      });
      setPaged(
        res || { pageNumber: page, pageSize, totalCount: 0, items: [] }
      );
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load audit history');
      setErrorMsg(e.message);
      onError?.(e);
    } finally {
      setLoading(false);
    }
  }, [
    typeof apiBaseUrl === 'function' ? apiBaseUrl() : apiBaseUrl,
    typeof token === 'function' ? token() : token,
    serviceCode,
    approvalFilter,
    importanceFilter,
    ipFilter,
    debouncedSearch,
    page,
    pageSize,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenApproval = (item: AuditLogItem, approve: boolean) => {
    setApprovalTarget({ item, approve });
    setApprovalNote('');
  };

  const handleConfirmApproval = async () => {
    if (!approvalTarget) return;
    setSubmittingApproval(true);
    try {
      const res = await setAuditLogApproval(auditConfig, {
        auditId: approvalTarget.item.auditId,
        isApproved: approvalTarget.approve,
        approvedBy: actorUserName || undefined,
        approvalNote: approvalNote.trim() || undefined,
      });
      const fallbackText = approvalTarget.approve
        ? mt('sb_audit_approved_ok', 'سابقه با موفقیت تأیید شد.', 'Audit record approved.')
        : mt('sb_audit_rejected_ok', 'سابقه رد شد.', 'Audit record rejected.');
      successMessage(
        resolveBackendMessage(res?.message?.message, {
          languageCode: lang,
          fallback: fallbackText,
        }) || fallbackText
      );
      if (res?.data) {
        onApprovalChanged?.(res.data);
      }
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
      const [auditRes, geoRes] = await Promise.all([
        fetchAuditByIpSummary(auditConfig, clientIp),
        ipApiBaseUrl
          ? requestIpApi<any>(
              { apiBaseUrl: ipApiBaseUrl, token: resolvedToken || undefined, headers, fetcher },
              '/SiteVisits/GetVisitorDetail',
              { query: { publicIp: clientIp } }
            ).catch(() => null)
          : Promise.resolve(null),
      ]);
      setIpSummaryData(auditRes);
      setIpGeoDetail(geoRes);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load IP audit summary');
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

  const renderApprovalChip = (item: AuditLogItem) => {
    const statusKey = getApprovalStatusMeta(item.approvalStatus);
    if (statusKey === 'approved') {
      return (
        <Chip
          size="small"
          color="success"
          icon={<CheckCircleRoundedIcon />}
          label={mt('sb_audit_status_approved', 'تأیید شده', 'Approved')}
        />
      );
    }
    if (statusKey === 'rejected') {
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
              {title || mt('sb_audit_title', 'سابقه عملیات‌های مهم سیستم برحسب IP (با تأییدیه)', 'Important Activity Audit History by IP')}
            </Typography>
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              icon={<ShieldRoundedIcon />}
              label={mt('sb_audit_important_only_badge', 'فقط رویدادهای مهم', 'Important Only')}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {mt(
              'sb_audit_subtitle',
              'ثبت تغییرات مهم همراه با IP، مرورگر، کاربر و وضعیت تأیید؛ زمان‌ها به‌صورت UTC ذخیره و به زمان کشور زبان فعال نمایش داده می‌شوند.',
              'Tracks important changes with actor IP, device, and approval workflow. Stored in UTC and displayed in active country timezone.'
            )}
          </Typography>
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
                placeholder={mt(
                  'sb_audit_search_placeholder',
                  'جستجو بر اساس IP، کاربر، کلید، موجودیت یا شرح...',
                  'Search IP, actor, entity, summary...'
                )}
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
            <Grid size={{ xs: 6, md: 3 }}>
              <SayyehBanSmartTextBox
                fullWidth
                inputType="IP"
                validateIpOnBlur={false}
                size="small"
                languageCode={lang}
                label={mt('sb_audit_filter_ip', 'فیلتر IP دقیق', 'Filter IP')}
                value={ipFilter}
                onChange={(e) => {
                  setIpFilter(e.target.value);
                  setPage(1);
                }}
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
            <Grid size={{ xs: 12, md: 2.5 }}>
              <SayyehBanSelect
                label={mt('sb_audit_filter_importance', 'سطح اهمیت', 'Importance')}
                value={importanceFilter === 'all' ? '' : importanceFilter}
                languageCode={lang}
                searchable={false}
                allowEmpty
                emptyLabel={mt('sb_audit_filter_all', 'همه', 'All')}
                options={[
                  { value: '2', label: mt('sb_audit_importance_important', 'مهم', 'Important') },
                  { value: '3', label: mt('sb_audit_importance_critical', 'حیاتی', 'Critical') },
                ]}
                onChange={(v) => {
                  setImportanceFilter(v ? String(v) : 'all');
                  setPage(1);
                }}
              />
            </Grid>
          </Grid>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{mt('sb_audit_col_person_ip', 'شخص و آدرس IP', 'Person & IP')}</TableCell>
                  <TableCell>{mt('sb_audit_col_action', 'عملیات و اهمیت', 'Action & Level')}</TableCell>
                  <TableCell>{mt('sb_audit_col_summary', 'موجودیت و شرح', 'Entity & Summary')}</TableCell>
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
                        {mt('sb_audit_empty', 'هنوز سابقه عملیات مهمی ثبت نشده است.', 'No important audit history found.')}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paged.items.map((row) => (
                    <TableRow key={row.auditId} hover>
                      <TableCell>
                        <Stack spacing={0.25}>
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                            {renderCountryFlagBadge(row.countryCode, row.countryName)}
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
                                textTransform: 'none',
                              }}
                            >
                              {row.clientIp}
                            </Button>
                          </Stack>
                          <Typography variant="caption" sx={{ fontWeight: 600 }}>
                            {row.actorUserName || row.actorUserId || 'Guest'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {[row.browser, row.os, row.deviceType].filter(Boolean).join(' · ') || row.clientPlatform || 'Web'}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Stack spacing={0.5} sx={{ alignItems: 'flex-start' }}>
                          <Chip
                            size="small"
                            color="primary"
                            variant="outlined"
                            label={row.actionType}
                          />
                          <Chip
                            size="small"
                            color={row.importanceLevel >= AuditImportanceLevel.Critical ? 'error' : 'info'}
                            label={
                              row.importanceLevel >= AuditImportanceLevel.Critical
                                ? mt('sb_audit_importance_critical', 'حیاتی', 'Critical')
                                : mt('sb_audit_importance_important', 'مهم', 'Important')
                            }
                          />
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 320 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                          {localizeAuditText(row.summary, { mt, languageCode })}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
                          {row.entityType} · {row.entityKey} ({row.serviceCode})
                        </Typography>
                      </TableCell>
                      <TableCell>{renderDateTimeCell(row.occurredAtUtc)}</TableCell>
                      <TableCell>
                        <Stack spacing={0.35} sx={{ alignItems: 'flex-start' }}>
                          {renderApprovalChip(row)}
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
                                onClick={() => handleOpenApproval(row, true)}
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
                                onClick={() => handleOpenApproval(row, false)}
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

      {/* Full Audit Record Details Dialog */}
      <Dialog open={Boolean(detailItem)} onClose={() => setDetailItem(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          {mt('sb_audit_detail_title', 'جزئیات کامل سابقه عملیات', 'Audit Record Details')} #{detailItem?.auditId}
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
                  <Typography variant="caption" color="text.secondary">
                    {mt('sb_audit_col_time', 'تاریخ و زمان', 'Date & Time')}
                  </Typography>
                  <Box>{renderDateTimeCell(detailItem.occurredAtUtc)}</Box>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">Request</Typography>
                  <Typography variant="body2" sx={{ fontFamily: MONO_FONT }}>
                    {detailItem.httpMethod || 'POST'} {detailItem.requestPath || '—'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">Environment</Typography>
                  <Typography variant="body2">
                    {[detailItem.browser, detailItem.os, detailItem.deviceType, detailItem.languageCode].filter(Boolean).join(' · ')}
                  </Typography>
                </Grid>
              </Grid>

              {detailItem.approvalNote && (
                <Alert severity={detailItem.isApproved ? 'success' : 'warning'}>
                  {detailItem.approvalNote}
                </Alert>
              )}

              {detailItem.beforeStateJson && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Before State</Typography>
                  <Box component="pre" sx={{ p: 1.5, borderRadius: 2, bgcolor: alpha(theme.palette.warning.main, 0.08), overflow: 'auto', fontSize: 12, fontFamily: MONO_FONT }}>
                    {detailItem.beforeStateJson}
                  </Box>
                </Box>
              )}

              {detailItem.afterStateJson && (
                <Box>
                  <Typography variant="caption" color="text.secondary">After State</Typography>
                  <Box component="pre" sx={{ p: 1.5, borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.08), overflow: 'auto', fontSize: 12, fontFamily: MONO_FONT }}>
                    {detailItem.afterStateJson}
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

      {/* Approve / Reject Confirmation Dialog */}
      <Dialog open={Boolean(approvalTarget)} onClose={() => setApprovalTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {approvalTarget?.approve
            ? mt('sb_audit_approve_btn', 'تأیید سابقه عملیات', 'Approve Audit Record')
            : mt('sb_audit_reject_btn', 'رد سابقه عملیات', 'Reject Audit Record')}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <Typography variant="body2">{localizeAuditText(approvalTarget?.item.summary, { mt, languageCode })}</Typography>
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

      {/* Person Activity Summary by IP Dialog */}
      <Dialog open={Boolean(ipSummaryTarget)} onClose={() => setIpSummaryTarget(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            {renderCountryFlagBadge(
              ipGeoDetail?.summary?.countryCode || ipSummaryData?.summary?.countryCode,
              ipGeoDetail?.summary?.country || ipSummaryData?.summary?.countryName,
              'md'
            )}
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {mt('sb_audit_ip_summary_title', 'سوابق مهم شخص برحسب IP:', 'Important Actions by IP:')}{' '}
              <Box component="span" sx={{ fontFamily: MONO_FONT }}>
                {ipSummaryTarget}
              </Box>
            </Typography>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          {ipSummaryLoading && <LinearProgress sx={{ mb: 2 }} />}
          {ipSummaryData && (
            <Stack spacing={2}>
              <Grid container spacing={1.5}>
                {[
                  { label: mt('sb_audit_metric_total', 'کل عملیات مهم', 'Total'), val: ipSummaryData.summary.totalActions },
                  { label: mt('sb_audit_status_pending', 'در انتظار', 'Pending'), val: ipSummaryData.summary.pendingCount },
                  { label: mt('sb_audit_status_approved', 'تأیید شده', 'Approved'), val: ipSummaryData.summary.approvedCount },
                  { label: mt('sb_audit_status_rejected', 'رد شده', 'Rejected'), val: ipSummaryData.summary.rejectedCount },
                  { label: mt('sb_audit_importance_critical', 'حیاتی', 'Critical'), val: ipSummaryData.summary.criticalCount },
                ].map((m) => (
                  <Grid key={m.label} size={{ xs: 4, sm: 2.4 }}>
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
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Alert>
              )}

              <Divider />

              <Stack spacing={0.75} sx={{ maxHeight: 280, overflowY: 'auto' }}>
                {ipSummaryData.recentActions.map((ev) => (
                  <Stack
                    key={ev.auditId}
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
                        [{ev.actionType}] {localizeAuditText(ev.summary, { mt, languageCode })}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {ev.actorUserName || 'Guest'} · {ev.browser || 'Web'} ({ev.os || 'OS'})
                      </Typography>
                    </Box>
                    <Stack spacing={0.25} sx={{ alignItems: 'flex-end', flexShrink: 0 }}>
                      {renderApprovalChip(ev)}
                      {renderDateTimeCell(ev.occurredAtUtc)}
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

export default AuditActivityHistory;
