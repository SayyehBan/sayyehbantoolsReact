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
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import PublicOffRoundedIcon from '@mui/icons-material/PublicOffRounded';
import GppGoodRoundedIcon from '@mui/icons-material/GppGoodRounded';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '../utilities/pager';
import { formatDateTime } from '../dateTime/localeDateTime';
import { MONO_FONT } from './theme';
import { SayyehBanPagination } from './SayyehBanPagination';
import {
  IpServiceApiConfig,
  renderCountryFlagBadge,
  requestIpApi,
} from './ipApiClient';

export interface CountrySanctionItem {
  countryNameId: number;
  countryCode: string;
  enName: string;
  faName: string;
  isSanctioned: boolean;
  restrictionID?: number | null;
  reason?: string | null;
  ruleUpdatedAt?: string | null;
  totalRanges: number;
  blockedRanges: number;
}

export interface PagedCountriesResult {
  items: CountrySanctionItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface IPRestrictionItem {
  restrictionID: number;
  ruleType: string;
  ruleName: string;
  ipAddress?: string | null;
  startIP?: string | null;
  endIP?: string | null;
  countryCode?: string | null;
  countryNameId?: number | null;
  countryFaName?: string | null;
  countryEnName?: string | null;
  isAllowed: boolean;
  isActive: boolean;
  isVisible: boolean;
  reason?: string | null;
  expiresAtUtc?: string | null;
  createdAtDate: string;
  updatedAtDate?: string | null;
}

export interface PagedIPRestrictionsResult {
  items: IPRestrictionItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface IPGeoPagedItem {
  id_IPGeoData: number;
  id_IP: number;
  local_IP?: string | null;
  public_IP?: string | null;
  country?: string | null;
  countryCode?: string | null;
  city?: string | null;
  isp?: string | null;
  lastSeenAtDate: string;
  hitCount: number;
  riskScore: number;
  riskLevel: string;
  isActive: boolean;
  isVisible: boolean;
  blockReason?: string | null;
}

export interface PagedIPGeoResult {
  items: IPGeoPagedItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface IPAccessCheckResult {
  isAllowed: boolean;
  isActive: boolean;
  isVisible: boolean;
  httpStatusCode: number;
  reason: string;
  iD_IP?: number | null;
  countryNameId?: number | null;
  countryCode?: string | null;
  riskScore: number;
  riskLevel: string;
}

export interface CountryIpSanctionsManagerProps extends IpServiceApiConfig {
  /** Optional language code ('fa' | 'en'). */
  languageCode?: string;
  /** Custom widget title. */
  title?: string;
  /** Initial active tab. */
  defaultTab?: 'countries' | 'ips' | 'rules';
  /** Initial page size (defaults to 10). */
  initialPageSize?: number;
  /** Page size options (defaults to [10, 25, 50, 100, 150, 200]). */
  pageSizeOptions?: readonly number[];
  /** Callback invoked after any sanction or IP rule change. */
  onSanctionChanged?: (payload: unknown) => void;
  /** Optional error callback. */
  onError?: (error: Error) => void;
  /** Whether private country sanction/activation actions are permitted for the current user. Defaults to true. */
  canManageCountries?: boolean;
  /** Whether private IPGeo blocking/unblocking actions are permitted. Defaults to `canManageCountries`. */
  canManageIps?: boolean;
  /** Whether private rule creation/toggling/deletion actions are permitted. Defaults to `canManageCountries`. */
  canManageRules?: boolean;
  /** Optional notice shown when mutation controls are locked due to missing private permission. */
  restrictedNotice?: string;
}

/**
 * Reusable Country Sanctions & IP Blocking Manager backed by API_IP_Addresses.
 * Allows sanctioning entire countries (blocking all IPs from that country),
 * toggling individual IPGeoData rows, managing IP/Range/Country rules, and testing IP access.
 */
export const CountryIpSanctionsManager: React.FC<CountryIpSanctionsManagerProps> = ({
  apiBaseUrl = '/ip/api/v1',
  token,
  headers,
  fetcher,
  languageCode = 'fa',
  title,
  defaultTab = 'countries',
  initialPageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onSanctionChanged,
  onError,
  canManageCountries = true,
  canManageIps,
  canManageRules,
  restrictedNotice,
}) => {
  const isFa = languageCode.toLowerCase().startsWith('fa');
  const allowCountryActions = Boolean(canManageCountries);
  const allowIpActions = canManageIps !== undefined ? Boolean(canManageIps) : allowCountryActions;
  const allowRuleActions = canManageRules !== undefined ? Boolean(canManageRules) : allowCountryActions;
  const hasAnyMutationAccess = allowCountryActions || allowIpActions || allowRuleActions;
  const apiConfig: IpServiceApiConfig = { apiBaseUrl, token, headers, fetcher };

  const tabMap = { countries: 0, ips: 1, rules: 2 };
  const [tab, setTab] = useState<number>(tabMap[defaultTab] ?? 0);

  // Countries tab state
  const [cPage, setCPage] = useState(1);
  const [cSize, setCSize] = useState(initialPageSize);
  const [cSearch, setCSearch] = useState('');
  const [cDebounced, setCDebounced] = useState('');
  const [cOnlySanctioned, setCOnlySanctioned] = useState<string>('');
  const [countriesData, setCountriesData] = useState<PagedCountriesResult>({
    items: [],
    totalCount: 0,
    pageNumber: 1,
    pageSize: initialPageSize,
    totalPages: 0,
  });

  // IPs tab state
  const [ipPage, setIpPage] = useState(1);
  const [ipSize, setIpSize] = useState(initialPageSize);
  const [ipSearch, setIpSearch] = useState('');
  const [ipDebounced, setIpDebounced] = useState('');
  const [ipOnlyBlocked, setIpOnlyBlocked] = useState<string>('');
  const [ipsData, setIpsData] = useState<PagedIPGeoResult>({
    items: [],
    totalCount: 0,
    pageNumber: 1,
    pageSize: initialPageSize,
    totalPages: 0,
  });

  // Rules tab state
  const [rPage, setRPage] = useState(1);
  const [rSize, setRSize] = useState(initialPageSize);
  const [rSearch, setRSearch] = useState('');
  const [rDebounced, setRDebounced] = useState('');
  const [rTypeFilter, setRTypeFilter] = useState('');
  const [rulesData, setRulesData] = useState<PagedIPRestrictionsResult>({
    items: [],
    totalCount: 0,
    pageNumber: 1,
    pageSize: initialPageSize,
    totalPages: 0,
  });

  // IP Check tester
  const [testIp, setTestIp] = useState('');
  const [testResult, setTestResult] = useState<IPAccessCheckResult | null>(null);
  const [testingIp, setTestingIp] = useState(false);

  // Add Rule Dialog
  const [ruleDialogOpen, setRuleDialogOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    ruleType: 'Country',
    ruleName: '',
    ipAddress: '',
    startIP: '',
    endIP: '',
    countryCode: '',
    isAllowed: false,
    reason: '',
  });

  // Country Sanction Reason Dialog
  const [sanctionTarget, setSanctionTarget] = useState<CountrySanctionItem | null>(null);
  const [sanctionReason, setSanctionReason] = useState('');

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setCDebounced(cSearch.trim());
      setCPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [cSearch]);

  useEffect(() => {
    const t = setTimeout(() => {
      setIpDebounced(ipSearch.trim());
      setIpPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [ipSearch]);

  useEffect(() => {
    const t = setTimeout(() => {
      setRDebounced(rSearch.trim());
      setRPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [rSearch]);

  const loadCountries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestIpApi<PagedCountriesResult>(apiConfig, '/IPRestrictions/GetCountriesPaged', {
        query: {
          pageNumber: cPage,
          pageSize: cSize,
          searchText: cDebounced || undefined,
          onlySanctioned: cOnlySanctioned === '' ? undefined : cOnlySanctioned === 'true',
        },
      });
      setCountriesData(res);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load countries');
      setFeedback({ type: 'error', text: e.message });
      onError?.(e);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, cPage, cSize, cDebounced, cOnlySanctioned]);

  const loadIps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestIpApi<PagedIPGeoResult>(apiConfig, '/IPRestrictions/GetIPGeoPaged', {
        query: {
          pageNumber: ipPage,
          pageSize: ipSize,
          searchText: ipDebounced || undefined,
          onlyBlocked: ipOnlyBlocked === '' ? undefined : ipOnlyBlocked === 'true',
        },
      });
      setIpsData(res);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load IPs');
      setFeedback({ type: 'error', text: e.message });
      onError?.(e);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, ipPage, ipSize, ipDebounced, ipOnlyBlocked]);

  const loadRules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestIpApi<PagedIPRestrictionsResult>(apiConfig, '/IPRestrictions/GetAllRulesPaged', {
        query: {
          pageNumber: rPage,
          pageSize: rSize,
          ruleType: rTypeFilter || undefined,
          searchText: rDebounced || undefined,
        },
      });
      setRulesData(res);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load rules');
      setFeedback({ type: 'error', text: e.message });
      onError?.(e);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, rPage, rSize, rTypeFilter, rDebounced]);

  useEffect(() => {
    if (tab === 0) loadCountries();
    else if (tab === 1) loadIps();
    else loadRules();
  }, [tab, loadCountries, loadIps, loadRules]);

  const handleToggleCountrySanction = async (country: CountrySanctionItem, nextSanctioned: boolean, reason?: string) => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await requestIpApi<{ message?: string }>(apiConfig, '/IPRestrictions/SetCountrySanction', {
        method: 'POST',
        body: {
          countryNameId: country.countryNameId,
          countryCode: country.countryCode,
          isSanctioned: nextSanctioned,
          reason: reason || (nextSanctioned ? (isFa ? 'تحریم دسترسی برحسب کشور' : 'Country sanctioned') : null),
        },
      });
      setFeedback({ type: 'success', text: res?.message || (isFa ? 'وضعیت تحریم کشور به‌روزرسانی شد.' : 'Updated.') });
      onSanctionChanged?.(res);
      await loadCountries();
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Country sanction update failed');
      setFeedback({ type: 'error', text: e.message });
      onError?.(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleIpBlock = async (row: IPGeoPagedItem) => {
    const nextBlock = row.isActive && row.isVisible;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await requestIpApi<{ message?: string }>(apiConfig, '/IPRestrictions/SetIPGeoVisibility', {
        method: 'POST',
        body: {
          iD_IPGeoData: row.id_IPGeoData,
          publicIP: row.public_IP,
          isActive: !nextBlock,
          isVisible: !nextBlock,
          blockReason: nextBlock ? (isFa ? 'مسدودشده توسط مدیر' : 'Blocked by admin') : null,
        },
      });
      setFeedback({ type: 'success', text: res?.message || (isFa ? 'وضعیت IP تغییر کرد.' : 'Updated.') });
      onSanctionChanged?.(res);
      await loadIps();
    } catch (err) {
      const e = err instanceof Error ? err : new Error('IP update failed');
      setFeedback({ type: 'error', text: e.message });
      onError?.(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await requestIpApi(apiConfig, '/IPRestrictions/UpsertRule', {
        method: 'POST',
        body: {
          ruleType: ruleForm.ruleType,
          ruleName: ruleForm.ruleName,
          ipAddress: ruleForm.ruleType === 'IP' ? ruleForm.ipAddress : null,
          startIP: ruleForm.ruleType === 'Range' ? ruleForm.startIP : null,
          endIP: ruleForm.ruleType === 'Range' ? ruleForm.endIP : null,
          countryCode: ruleForm.ruleType === 'Country' ? ruleForm.countryCode.toUpperCase() : null,
          isAllowed: ruleForm.isAllowed,
          isActive: true,
          isVisible: ruleForm.isAllowed,
          reason: ruleForm.reason || null,
        },
      });
      setRuleDialogOpen(false);
      setFeedback({ type: 'success', text: isFa ? 'قانون با موفقیت ذخیره شد.' : 'Rule saved.' });
      onSanctionChanged?.(res);
      await loadRules();
    } catch (err) {
      const e2 = err instanceof Error ? err : new Error('Save rule failed');
      setFeedback({ type: 'error', text: e2.message });
      onError?.(e2);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleRule = async (rule: IPRestrictionItem) => {
    setLoading(true);
    try {
      const next = !rule.isActive;
      const res = await requestIpApi(apiConfig, '/IPRestrictions/SetRuleStatus', {
        method: 'POST',
        body: {
          restrictionID: rule.restrictionID,
          isActive: next,
          isVisible: rule.isAllowed ? next : !next,
        },
      });
      onSanctionChanged?.(res);
      await loadRules();
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Status update failed');
      setFeedback({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRule = async (id: number) => {
    setLoading(true);
    try {
      const res = await requestIpApi(apiConfig, '/IPRestrictions/DeleteRule', {
        method: 'DELETE',
        query: { restrictionId: id },
      });
      onSanctionChanged?.(res);
      await loadRules();
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Delete rule failed');
      setFeedback({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIp = async () => {
    if (!testIp.trim()) return;
    setTestingIp(true);
    setTestResult(null);
    try {
      const fetchFn = fetcher || fetch;
      const cleanBase = (apiBaseUrl || '/ip/api/v1').replace(/\/+$/, '');
      const hdrs: Record<string, string> = { Accept: 'application/json', ...(headers || {}) };
      if (token) hdrs.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
      const res = await fetchFn(
        `${cleanBase}/IPRestrictions/CheckIPAccess?ip=${encodeURIComponent(testIp.trim())}`,
        { headers: hdrs }
      );
      const data = await res.json();
      setTestResult(data);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Check IP failed');
      setFeedback({ type: 'error', text: e.message });
    } finally {
      setTestingIp(false);
    }
  };

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' } }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <PublicOffRoundedIcon color="error" />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {title || (isFa ? 'تحریم کشورها و مسدودسازی دسترسی IPها' : 'Country Sanctions & IP Blocking')}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1}>
          {allowRuleActions && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddRoundedIcon />}
              onClick={() => setRuleDialogOpen(true)}
            >
              {isFa ? 'افزودن قانون دستی' : 'Add Rule'}
            </Button>
          )}
          <Button
            size="small"
            variant="contained"
            startIcon={<RefreshRoundedIcon />}
            disabled={loading}
            onClick={() => (tab === 0 ? loadCountries() : tab === 1 ? loadIps() : loadRules())}
          >
            {isFa ? 'بروزرسانی' : 'Refresh'}
          </Button>
        </Stack>
      </Stack>

      {!hasAnyMutationAccess && (
        <Alert severity="info">
          {restrictedNotice ||
            (isFa
              ? 'حالت فقط خواندنی: فعال و غیرفعال کردن کشور و قوانین مسدودسازی نیازمند سطح دسترسی خصوصی است.'
              : 'Read-only mode: activating/deactivating countries and rules requires private admin permission.')}
        </Alert>
      )}

      {/* Quick IP Access Tester */}
      <Card variant="outlined">
        <CardContent sx={{ py: 1.5 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}
          >
            <TextField
              size="small"
              label={isFa ? 'تست دسترسی IP (مثلاً 8.8.8.8)' : 'Test IP Access'}
              value={testIp}
              onChange={(e) => setTestIp(e.target.value)}
              sx={{ minWidth: 240, direction: 'ltr' }}
            />
            <Button
              variant="outlined"
              startIcon={<ShieldRoundedIcon />}
              disabled={testingIp || !testIp.trim()}
              onClick={handleCheckIp}
            >
              {isFa ? 'بررسی مسدودیت IP' : 'Check IP'}
            </Button>
            {testResult && (
              <Alert
                severity={testResult.isAllowed ? 'success' : 'error'}
                sx={{ py: 0.25, flex: 1 }}
                icon={testResult.isAllowed ? <GppGoodRoundedIcon /> : <BlockRoundedIcon />}
              >
                <strong>{testResult.httpStatusCode}</strong> ·{' '}
                {testResult.countryCode ? `[${testResult.countryCode}] ` : ''}
                {testResult.reason}
              </Alert>
            )}
          </Stack>
        </CardContent>
      </Card>

      {feedback && (
        <Alert severity={feedback.type} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}
      {loading && <LinearProgress sx={{ borderRadius: 2 }} />}

      <Card>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab label={isFa ? 'تحریم برحسب کشور' : 'Country Sanctions'} />
          <Tab label={isFa ? 'IPهای ثبت‌شده و مسدود' : 'Tracked / Blocked IPs'} />
          <Tab label={isFa ? 'قوانین محدودسازی (IP / Range / Country)' : 'Restriction Rules'} />
        </Tabs>

        <CardContent>
          {/* TAB 0: COUNTRIES */}
          {tab === 0 && (
            <Stack spacing={2}>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, md: 8 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder={isFa ? 'جستجوی نام کشور (فارسی/انگلیسی) یا کد کشور مثل US...' : 'Search country...'}
                    value={cSearch}
                    onChange={(e) => setCSearch(e.target.value)}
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
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label={isFa ? 'وضعیت تحریم' : 'Sanction Status'}
                    value={cOnlySanctioned}
                    onChange={(e) => {
                      setCOnlySanctioned(e.target.value);
                      setCPage(1);
                    }}
                  >
                    <MenuItem value="">{isFa ? 'همه کشورها' : 'All Countries'}</MenuItem>
                    <MenuItem value="true">{isFa ? 'فقط کشورهای تحریم‌شده' : 'Sanctioned Only'}</MenuItem>
                    <MenuItem value="false">{isFa ? 'فقط کشورهای مجاز' : 'Allowed Only'}</MenuItem>
                  </TextField>
                </Grid>
              </Grid>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{isFa ? 'کشور' : 'Country'}</TableCell>
                      <TableCell>{isFa ? 'کد' : 'Code'}</TableCell>
                      <TableCell align="center">{isFa ? 'تعداد رنج IP' : 'IP Ranges'}</TableCell>
                      <TableCell>{isFa ? 'وضعیت سرویس‌دهی' : 'Status'}</TableCell>
                      <TableCell>{isFa ? 'دلیل تحریم' : 'Reason'}</TableCell>
                      <TableCell align="center">{isFa ? 'عملیات' : 'Action'}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {countriesData.items.map((c) => (
                      <TableRow key={c.countryNameId} hover>
                        <TableCell>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            {renderCountryFlagBadge(c.countryCode, c.enName)}
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {isFa ? c.faName : c.enName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {isFa ? c.enName : c.faName}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Chip size="small" variant="outlined" label={c.countryCode} sx={{ fontFamily: MONO_FONT }} />
                        </TableCell>
                        <TableCell align="center" sx={{ fontFamily: MONO_FONT }}>
                          {c.totalRanges}
                          {c.blockedRanges > 0 && ` (${c.blockedRanges} ${isFa ? 'مسدود' : 'blocked'})`}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            color={c.isSanctioned ? 'error' : 'success'}
                            label={
                              c.isSanctioned
                                ? isFa
                                  ? 'تحریم / مسدود'
                                  : 'Sanctioned'
                                : isFa
                                  ? 'مجاز'
                                  : 'Allowed'
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="text.secondary">
                            {c.reason || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          {!allowCountryActions ? (
                            <Chip
                              size="small"
                              variant="outlined"
                              label={isFa ? 'خصوصی' : 'Restricted'}
                            />
                          ) : c.isSanctioned ? (
                            <Button
                              size="small"
                              color="success"
                              variant="outlined"
                              startIcon={<CheckCircleRoundedIcon />}
                              onClick={() => handleToggleCountrySanction(c, false)}
                            >
                              {isFa ? 'رفع تحریم' : 'Lift'}
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              color="error"
                              variant="contained"
                              startIcon={<BlockRoundedIcon />}
                              onClick={() => {
                                setSanctionTarget(c);
                                setSanctionReason(
                                  isFa
                                    ? `مسدودسازی کامل ترافیک کشور ${c.faName}`
                                    : `Country sanction: ${c.enName}`
                                );
                              }}
                            >
                              {isFa ? 'تحریم کشور' : 'Sanction'}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <SayyehBanPagination
                totalCount={countriesData.totalCount}
                page={cPage}
                pageSize={cSize}
                pageSizeOptions={pageSizeOptions}
                onPageChange={setCPage}
                onPageSizeChange={(sz) => {
                  setCSize(sz);
                  setCPage(1);
                }}
                languageCode={languageCode}
                itemLabel={isFa ? 'کشور' : 'countries'}
                disabled={loading}
              />
            </Stack>
          )}

          {/* TAB 1: IPGEODATA */}
          {tab === 1 && (
            <Stack spacing={2}>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, md: 8 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder={isFa ? 'جستجوی IP، شهر، کشور یا دلیل مسدودسازی...' : 'Search IP...'}
                    value={ipSearch}
                    onChange={(e) => setIpSearch(e.target.value)}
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
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label={isFa ? 'فیلتر وضعیت' : 'Status Filter'}
                    value={ipOnlyBlocked}
                    onChange={(e) => {
                      setIpOnlyBlocked(e.target.value);
                      setIpPage(1);
                    }}
                  >
                    <MenuItem value="">{isFa ? 'همه IPها' : 'All IPs'}</MenuItem>
                    <MenuItem value="true">{isFa ? 'فقط مسدودشده‌ها' : 'Blocked Only'}</MenuItem>
                    <MenuItem value="false">{isFa ? 'فقط مجازها' : 'Allowed Only'}</MenuItem>
                  </TextField>
                </Grid>
              </Grid>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>IP</TableCell>
                      <TableCell>{isFa ? 'کشور / شهر' : 'Location'}</TableCell>
                      <TableCell>{isFa ? 'ISP / ریسک' : 'ISP / Risk'}</TableCell>
                      <TableCell align="center">{isFa ? 'تکرار' : 'Hits'}</TableCell>
                      <TableCell>{isFa ? 'وضعیت' : 'Status'}</TableCell>
                      <TableCell align="center">{isFa ? 'مسدودسازی' : 'Block'}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {ipsData.items.map((row) => {
                      const isBlocked = !row.isActive || !row.isVisible;
                      return (
                        <TableRow key={row.id_IPGeoData} hover>
                          <TableCell sx={{ fontFamily: MONO_FONT, fontWeight: 700 }}>
                            {row.public_IP}
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
                              {renderCountryFlagBadge(row.countryCode, row.country)}
                              <Typography variant="body2">
                                {row.country || '—'} {row.city ? `· ${row.city}` : ''}
                              </Typography>
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {row.isp || '—'} · {row.riskLevel} ({row.riskScore})
                            </Typography>
                          </TableCell>
                          <TableCell align="center">{row.hitCount}</TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              color={isBlocked ? 'error' : 'success'}
                              label={isBlocked ? (isFa ? 'مسدود' : 'Blocked') : isFa ? 'مجاز' : 'Active'}
                            />
                          </TableCell>
                          <TableCell align="center">
                            {allowIpActions ? (
                              <Button
                                size="small"
                                color={isBlocked ? 'success' : 'error'}
                                variant="outlined"
                                onClick={() => handleToggleIpBlock(row)}
                              >
                                {isBlocked ? (isFa ? 'آزادسازی' : 'Unblock') : isFa ? 'مسدود کردن' : 'Block'}
                              </Button>
                            ) : (
                              <Chip size="small" variant="outlined" label={isFa ? 'خصوصی' : 'Restricted'} />
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              <SayyehBanPagination
                totalCount={ipsData.totalCount}
                page={ipPage}
                pageSize={ipSize}
                pageSizeOptions={pageSizeOptions}
                onPageChange={setIpPage}
                onPageSizeChange={(sz) => {
                  setIpSize(sz);
                  setIpPage(1);
                }}
                languageCode={languageCode}
                itemLabel={isFa ? 'IP' : 'IPs'}
                disabled={loading}
              />
            </Stack>
          )}

          {/* TAB 2: RULES */}
          {tab === 2 && (
            <Stack spacing={2}>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, md: 8 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder={isFa ? 'جستجو در قوانین محدودیت...' : 'Search rules...'}
                    value={rSearch}
                    onChange={(e) => setRSearch(e.target.value)}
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
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label={isFa ? 'نوع قانون' : 'Rule Type'}
                    value={rTypeFilter}
                    onChange={(e) => {
                      setRTypeFilter(e.target.value);
                      setRPage(1);
                    }}
                  >
                    <MenuItem value="">{isFa ? 'همه انواع' : 'All Types'}</MenuItem>
                    <MenuItem value="Country">Country</MenuItem>
                    <MenuItem value="IP">IP</MenuItem>
                    <MenuItem value="Range">Range</MenuItem>
                  </TextField>
                </Grid>
              </Grid>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{isFa ? 'نوع' : 'Type'}</TableCell>
                      <TableCell>{isFa ? 'عنوان قانون' : 'Rule Name'}</TableCell>
                      <TableCell>{isFa ? 'هدف (IP / بازه / کشور)' : 'Target'}</TableCell>
                      <TableCell>{isFa ? 'اثر' : 'Effect'}</TableCell>
                      <TableCell>{isFa ? 'فعال' : 'Active'}</TableCell>
                      <TableCell>{isFa ? 'تاریخ' : 'Date'}</TableCell>
                      <TableCell align="center">{isFa ? 'حذف' : 'Delete'}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rulesData.items.map((r) => (
                      <TableRow key={r.restrictionID} hover>
                        <TableCell>
                          <Chip size="small" variant="outlined" label={r.ruleType} />
                        </TableCell>
                        <TableCell>{r.ruleName}</TableCell>
                        <TableCell sx={{ fontFamily: MONO_FONT }}>
                          {r.ruleType === 'Country' ? (
                            <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
                              {renderCountryFlagBadge(r.countryCode, r.countryEnName)}
                              <span>
                                {r.countryCode || ''} {r.countryFaName || r.countryEnName || ''}
                              </span>
                            </Stack>
                          ) : r.ruleType === 'Range' ? (
                            `${r.startIP} - ${r.endIP}`
                          ) : (
                            r.ipAddress
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            color={r.isAllowed ? 'success' : 'error'}
                            label={r.isAllowed ? 'Whitelist' : isFa ? 'مسدود' : 'Block'}
                          />
                        </TableCell>
                        <TableCell>
                          <Switch
                            size="small"
                            checked={r.isActive}
                            disabled={!allowRuleActions}
                            onChange={() => handleToggleRule(r)}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="text.secondary">
                            {formatDateTime(r.updatedAtDate || r.createdAtDate, languageCode)}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          {allowRuleActions ? (
                            <Tooltip title={isFa ? 'حذف قانون' : 'Delete'}>
                              <IconButton size="small" color="error" onClick={() => handleDeleteRule(r.restrictionID)}>
                                <DeleteRoundedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <SayyehBanPagination
                totalCount={rulesData.totalCount}
                page={rPage}
                pageSize={rSize}
                pageSizeOptions={pageSizeOptions}
                onPageChange={setRPage}
                onPageSizeChange={(sz) => {
                  setRSize(sz);
                  setRPage(1);
                }}
                languageCode={languageCode}
                itemLabel={isFa ? 'قانون' : 'rules'}
                disabled={loading}
              />
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Confirm Country Sanction Dialog */}
      <Dialog open={Boolean(sanctionTarget)} onClose={() => setSanctionTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {isFa ? `تحریم کشور ${sanctionTarget?.faName}` : `Sanction ${sanctionTarget?.enName}`}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            size="small"
            multiline
            rows={2}
            sx={{ mt: 1 }}
            label={isFa ? 'دلیل تحریم / مسدودسازی' : 'Reason'}
            value={sanctionReason}
            onChange={(e) => setSanctionReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSanctionTarget(null)}>{isFa ? 'انصراف' : 'Cancel'}</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (!sanctionTarget) return;
              const target = sanctionTarget;
              setSanctionTarget(null);
              handleToggleCountrySanction(target, true, sanctionReason);
            }}
          >
            {isFa ? 'تأیید و تحریم کشور' : 'Confirm Sanction'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Manual Rule Dialog */}
      <Dialog open={ruleDialogOpen} onClose={() => setRuleDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{isFa ? 'ثبت قانون محدودسازی جدید' : 'Add Restriction Rule'}</DialogTitle>
        <form onSubmit={handleSaveRule}>
          <DialogContent dividers>
            <Stack spacing={2}>
              <TextField
                select
                size="small"
                label={isFa ? 'نوع قانون' : 'Rule Type'}
                value={ruleForm.ruleType}
                onChange={(e) => setRuleForm((p) => ({ ...p, ruleType: e.target.value }))}
              >
                <MenuItem value="Country">Country</MenuItem>
                <MenuItem value="IP">IP</MenuItem>
                <MenuItem value="Range">Range</MenuItem>
              </TextField>

              <TextField
                required
                size="small"
                label={isFa ? 'عنوان قانون' : 'Rule Name'}
                value={ruleForm.ruleName}
                onChange={(e) => setRuleForm((p) => ({ ...p, ruleName: e.target.value }))}
              />

              {ruleForm.ruleType === 'Country' && (
                <TextField
                  required
                  size="small"
                  label={isFa ? 'کد دوحرفی کشور (مثلاً US, IL, DE)' : 'Country Code (2-letter)'}
                  value={ruleForm.countryCode}
                  onChange={(e) => setRuleForm((p) => ({ ...p, countryCode: e.target.value.toUpperCase() }))}
                  sx={{ direction: 'ltr' }}
                />
              )}

              {ruleForm.ruleType === 'IP' && (
                <TextField
                  required
                  size="small"
                  label="IPv4"
                  value={ruleForm.ipAddress}
                  onChange={(e) => setRuleForm((p) => ({ ...p, ipAddress: e.target.value }))}
                  sx={{ direction: 'ltr' }}
                />
              )}

              {ruleForm.ruleType === 'Range' && (
                <Stack direction="row" spacing={1.5}>
                  <TextField
                    required
                    fullWidth
                    size="small"
                    label="Start IP"
                    value={ruleForm.startIP}
                    onChange={(e) => setRuleForm((p) => ({ ...p, startIP: e.target.value }))}
                    sx={{ direction: 'ltr' }}
                  />
                  <TextField
                    required
                    fullWidth
                    size="small"
                    label="End IP"
                    value={ruleForm.endIP}
                    onChange={(e) => setRuleForm((p) => ({ ...p, endIP: e.target.value }))}
                    sx={{ direction: 'ltr' }}
                  />
                </Stack>
              )}

              <FormControlLabel
                control={
                  <Switch
                    checked={ruleForm.isAllowed}
                    onChange={(e) => setRuleForm((p) => ({ ...p, isAllowed: e.target.checked }))}
                  />
                }
                label={isFa ? 'استثنای مجاز (Whitelist) باشد' : 'Allow (Whitelist)'}
              />

              <TextField
                size="small"
                multiline
                rows={2}
                label={isFa ? 'توضیح / دلیل' : 'Reason'}
                value={ruleForm.reason}
                onChange={(e) => setRuleForm((p) => ({ ...p, reason: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRuleDialogOpen(false)}>{isFa ? 'انصراف' : 'Cancel'}</Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {isFa ? 'ذخیره قانون' : 'Save Rule'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Stack>
  );
};

export default CountryIpSanctionsManager;
