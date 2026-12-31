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
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded';
import RestoreFromTrashRoundedIcon from '@mui/icons-material/RestoreFromTrashRounded';
import DeleteForeverRoundedIcon from '@mui/icons-material/DeleteForeverRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import PublicOffRoundedIcon from '@mui/icons-material/PublicOffRounded';
import GppGoodRoundedIcon from '@mui/icons-material/GppGoodRounded';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '../utilities/pager';
import { formatDateTime } from '../dateTime/localeDateTime';
import { MONO_FONT } from './theme';
import { SayyehBanPagination } from './SayyehBanPagination';
import { SayyehBanSelect } from './SayyehBanSelect';
import { SayyehBanSmartTextBox } from './SayyehBanSmartTextBox';
import { LanguageFlag } from './LanguageFlag';
import {
  IpServiceApiConfig,
  renderCountryFlagBadge,
  requestIpApi,
} from './ipApiClient';
import { useMuiTranslator } from './muiI18n';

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
  languageCode,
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
  const { lang, isFa, mt } = useMuiTranslator(languageCode, 'rtl');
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

  // Rules Trash Dialog
  const [ruleTrashOpen, setRuleTrashOpen] = useState(false);
  const [ruleTrashPage, setRuleTrashPage] = useState(1);
  const [ruleTrashSize, setRuleTrashSize] = useState(10);
  const [ruleTrashSearch, setRuleTrashSearch] = useState('');
  const [ruleTrashDebounced, setRuleTrashDebounced] = useState('');
  const [ruleTrashData, setRuleTrashData] = useState<PagedIPRestrictionsResult>({
    items: [],
    totalCount: 0,
    pageNumber: 1,
    pageSize: 10,
    totalPages: 0,
  });
  const [ruleTrashLoading, setRuleTrashLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setRuleTrashDebounced(ruleTrashSearch.trim());
      setRuleTrashPage(1);
    }, 320);
    return () => clearTimeout(t);
  }, [ruleTrashSearch]);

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

  const loadDeletedRules = useCallback(async () => {
    setRuleTrashLoading(true);
    try {
      const res = await requestIpApi<PagedIPRestrictionsResult>(apiConfig, '/IPRestrictions/GetDeletedRulesPaged', {
        query: {
          pageNumber: ruleTrashPage,
          pageSize: ruleTrashSize,
          searchText: ruleTrashDebounced || undefined,
        },
      });
      setRuleTrashData(res);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load deleted rules');
      setFeedback({ type: 'error', text: e.message });
      onError?.(e);
    } finally {
      setRuleTrashLoading(false);
    }
  }, [apiBaseUrl, token, ruleTrashPage, ruleTrashSize, ruleTrashDebounced]);

  useEffect(() => {
    if (ruleTrashOpen) {
      loadDeletedRules();
    }
  }, [ruleTrashOpen, loadDeletedRules]);

  const searchCountriesRemote = useCallback(
    async (queryText: string): Promise<CountrySanctionItem[]> => {
      const res = await requestIpApi<PagedCountriesResult>(apiConfig, '/IPRestrictions/GetCountriesPaged', {
        query: {
          pageNumber: 1,
          pageSize: 30,
          searchText: queryText || undefined,
        },
      });
      return res?.items || [];
    },
    [apiBaseUrl, token]
  );

  const handleRestoreRule = async (id: number) => {
    setRuleTrashLoading(true);
    try {
      const res = await requestIpApi<{ message?: string }>(apiConfig, '/IPRestrictions/RestoreRule', {
        method: 'POST',
        query: { restrictionId: id },
      });
      setFeedback({ type: 'success', text: res?.message || mt('sb_trash_restored', 'قانون از سطل زباله بازیابی شد.', 'Rule restored.') });
      onSanctionChanged?.(res);
      await Promise.all([loadDeletedRules(), loadRules()]);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Restore rule failed');
      setFeedback({ type: 'error', text: e.message });
    } finally {
      setRuleTrashLoading(false);
    }
  };

  const handlePermanentDeleteRule = async (id: number) => {
    setRuleTrashLoading(true);
    try {
      const res = await requestIpApi<{ message?: string }>(apiConfig, '/IPRestrictions/PermanentDeleteRule', {
        method: 'DELETE',
        query: { restrictionId: id },
      });
      setFeedback({ type: 'success', text: res?.message || mt('sb_trash_deleted_forever', 'قانون برای همیشه حذف شد.', 'Rule permanently deleted.') });
      onSanctionChanged?.(res);
      await loadDeletedRules();
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Permanent delete rule failed');
      setFeedback({ type: 'error', text: e.message });
    } finally {
      setRuleTrashLoading(false);
    }
  };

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
      setFeedback({ type: 'success', text: res?.message || mt('sb_sanctions_updated_country', 'وضعیت تحریم کشور به‌روزرسانی شد.', 'Country sanction updated.') });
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
      setFeedback({ type: 'success', text: res?.message || mt('sb_sanctions_updated_ip', 'وضعیت IP تغییر کرد.', 'IP status updated.') });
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
      setFeedback({ type: 'success', text: mt('sb_sanctions_saved_rule', 'قانون با موفقیت ذخیره شد.', 'Rule saved.') });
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
            {title || mt('sb_sanctions_title', 'تحریم کشورها و مسدودسازی دسترسی IPها', 'Country Sanctions & IP Blocking')}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1}>
          {allowRuleActions && (
            <>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                startIcon={<DeleteSweepRoundedIcon />}
                onClick={() => setRuleTrashOpen(true)}
              >
                {mt('sb_trash_btn', 'سطل آشغال', 'Trash')}
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<AddRoundedIcon />}
                onClick={() => setRuleDialogOpen(true)}
              >
                {mt('sb_sanctions_add_rule', 'افزودن قانون دستی', 'Add Rule')}
              </Button>
            </>
          )}
          <Button
            size="small"
            variant="contained"
            startIcon={<RefreshRoundedIcon />}
            disabled={loading}
            onClick={() => (tab === 0 ? loadCountries() : tab === 1 ? loadIps() : loadRules())}
          >
            {mt('sb_sanctions_refresh', 'بروزرسانی', 'Refresh')}
          </Button>
        </Stack>
      </Stack>

      {!hasAnyMutationAccess && (
        <Alert severity="info">
          {restrictedNotice ||
            mt(
              'sb_sanctions_readonly_notice',
              'حالت فقط خواندنی: فعال و غیرفعال کردن کشور و قوانین مسدودسازی نیازمند سطح دسترسی خصوصی است.',
              'Read-only mode: activating or deactivating countries and rules requires private admin permission.'
            )}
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
            <SayyehBanSmartTextBox
              inputType="IP"
              size="small"
              languageCode={lang}
              label={mt('sb_sanctions_test_ip_label', 'تست دسترسی IP (مثلاً 8.8.8.8)', 'Test IP Access')}
              value={testIp}
              onChange={(e) => setTestIp(e.target.value)}
              sx={{ minWidth: 240 }}
            />
            <Button
              variant="outlined"
              startIcon={<ShieldRoundedIcon />}
              disabled={testingIp || !testIp.trim()}
              onClick={handleCheckIp}
            >
              {mt('sb_sanctions_check_ip_btn', 'بررسی مسدودیت IP', 'Check IP')}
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
          <Tab label={mt('sb_sanctions_tab_countries', 'تحریم برحسب کشور', 'Country Sanctions')} />
          <Tab label={mt('sb_sanctions_tab_ips', 'IPهای ثبت‌شده و مسدود', 'Tracked / Blocked IPs')} />
          <Tab label={mt('sb_sanctions_tab_rules', 'قوانین محدودسازی (IP / Range / Country)', 'Restriction Rules')} />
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
                    placeholder={mt('sb_sanctions_search_country', 'جستجوی نام کشور (فارسی/انگلیسی) یا کد کشور مثل US...', 'Search country...')}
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
                  <SayyehBanSelect
                    label={mt('sb_sanctions_filter_status', 'وضعیت تحریم', 'Sanction Status')}
                    value={cOnlySanctioned}
                    languageCode={lang}
                    searchable={false}
                    allowEmpty
                    emptyLabel={mt('sb_sanctions_all_countries', 'همه کشورها', 'All Countries')}
                    options={[
                      { value: 'true', label: mt('sb_sanctions_only_sanctioned', 'فقط کشورهای تحریم‌شده', 'Sanctioned Only') },
                      { value: 'false', label: mt('sb_sanctions_only_allowed', 'فقط کشورهای مجاز', 'Allowed Only') },
                    ]}
                    onChange={(v) => {
                      setCOnlySanctioned(String(v));
                      setCPage(1);
                    }}
                  />
                </Grid>
              </Grid>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{mt('sb_sanctions_col_country', 'کشور', 'Country')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_code', 'کد', 'Code')}</TableCell>
                      <TableCell align="center">{mt('sb_sanctions_col_ranges', 'تعداد رنج IP', 'IP Ranges')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_service_status', 'وضعیت سرویس‌دهی', 'Status')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_reason', 'دلیل تحریم', 'Reason')}</TableCell>
                      <TableCell align="center">{mt('sb_sanctions_col_action', 'عملیات', 'Action')}</TableCell>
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
                          {c.blockedRanges > 0 && ` (${c.blockedRanges} ${mt('sb_visits_blocked', 'مسدود', 'blocked')})`}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            color={c.isSanctioned ? 'error' : 'success'}
                            label={
                              c.isSanctioned
                                ? mt('sb_sanctions_status_sanctioned', 'تحریم / مسدود', 'Sanctioned')
                                : mt('sb_sanctions_status_allowed', 'مجاز', 'Allowed')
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
                              label={mt('sb_sanctions_private_chip', 'خصوصی', 'Restricted')}
                            />
                          ) : c.isSanctioned ? (
                            <Button
                              size="small"
                              color="success"
                              variant="outlined"
                              startIcon={<CheckCircleRoundedIcon />}
                              onClick={() => handleToggleCountrySanction(c, false)}
                            >
                              {mt('sb_sanctions_lift_btn', 'رفع تحریم', 'Lift')}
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
                              {mt('sb_sanctions_sanction_btn', 'تحریم کشور', 'Sanction')}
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
                languageCode={lang}
                itemLabel={mt('sb_sanctions_country_label', 'کشور', 'countries')}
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
                    placeholder={mt('sb_sanctions_search_ip', 'جستجوی IP، شهر، کشور یا دلیل مسدودسازی...', 'Search IP...')}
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
                  <SayyehBanSelect
                    label={mt('sb_sanctions_ip_status_filter', 'فیلتر وضعیت', 'Status Filter')}
                    value={ipOnlyBlocked}
                    languageCode={lang}
                    searchable={false}
                    allowEmpty
                    emptyLabel={mt('sb_sanctions_all_ips', 'همه IPها', 'All IPs')}
                    options={[
                      { value: 'true', label: mt('sb_sanctions_blocked_only', 'فقط مسدودشده‌ها', 'Blocked Only') },
                      { value: 'false', label: mt('sb_sanctions_allowed_only', 'فقط مجازها', 'Allowed Only') },
                    ]}
                    onChange={(v) => {
                      setIpOnlyBlocked(String(v));
                      setIpPage(1);
                    }}
                  />
                </Grid>
              </Grid>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>IP</TableCell>
                      <TableCell>{mt('sb_sanctions_col_location', 'کشور / شهر', 'Location')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_isp_risk', 'ISP / ریسک', 'ISP / Risk')}</TableCell>
                      <TableCell align="center">{mt('sb_sanctions_col_hits', 'تکرار', 'Hits')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_service_status', 'وضعیت', 'Status')}</TableCell>
                      <TableCell align="center">{mt('sb_sanctions_col_block', 'مسدودسازی', 'Block')}</TableCell>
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
                              label={
                                isBlocked
                                  ? mt('sb_visits_blocked', 'مسدود', 'Blocked')
                                  : mt('sb_sanctions_active_chip', 'مجاز', 'Active')
                              }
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
                                {isBlocked
                                  ? mt('sb_sanctions_unblock_btn', 'آزادسازی', 'Unblock')
                                  : mt('sb_sanctions_block_btn', 'مسدود کردن', 'Block')}
                              </Button>
                            ) : (
                              <Chip size="small" variant="outlined" label={mt('sb_sanctions_private_chip', 'خصوصی', 'Restricted')} />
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
                languageCode={lang}
                itemLabel="IP"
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
                    placeholder={mt('sb_sanctions_search_rules', 'جستجو در قوانین محدودیت...', 'Search rules...')}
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
                  <SayyehBanSelect
                    label={mt('sb_sanctions_rule_type', 'نوع قانون', 'Rule Type')}
                    value={rTypeFilter}
                    languageCode={lang}
                    searchable={false}
                    allowEmpty
                    emptyLabel={mt('sb_sanctions_all_types', 'همه انواع', 'All Types')}
                    options={[
                      { value: 'Country', label: 'Country' },
                      { value: 'IP', label: 'IP' },
                      { value: 'Range', label: 'Range' },
                    ]}
                    onChange={(v) => {
                      setRTypeFilter(String(v));
                      setRPage(1);
                    }}
                  />
                </Grid>
              </Grid>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{mt('sb_sanctions_col_type', 'نوع', 'Type')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_rule_name', 'عنوان قانون', 'Rule Name')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_target', 'هدف (IP / بازه / کشور)', 'Target')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_effect', 'اثر', 'Effect')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_active', 'فعال', 'Active')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_date', 'تاریخ', 'Date')}</TableCell>
                      <TableCell align="center">{mt('sb_sanctions_col_delete', 'حذف', 'Delete')}</TableCell>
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
                            label={r.isAllowed ? 'Whitelist' : mt('sb_sanctions_block_btn', 'مسدود', 'Block')}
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
                            {formatDateTime(r.updatedAtDate || r.createdAtDate, lang)}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          {allowRuleActions ? (
                            <Tooltip title={mt('sb_sanctions_col_delete', 'حذف قانون', 'Delete')}>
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
                languageCode={lang}
                itemLabel={mt('sb_sanctions_rule_label', 'قانون', 'rules')}
                disabled={loading}
              />
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Confirm Country Sanction Dialog */}
      <Dialog open={Boolean(sanctionTarget)} onClose={() => setSanctionTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {mt('sb_sanctions_dialog_sanction_title', 'تحریم کشور', 'Sanction')}{' '}
          {isFa ? sanctionTarget?.faName : sanctionTarget?.enName}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            size="small"
            multiline
            rows={2}
            sx={{ mt: 1 }}
            label={mt('sb_sanctions_dialog_reason_label', 'دلیل تحریم / مسدودسازی', 'Reason')}
            value={sanctionReason}
            onChange={(e) => setSanctionReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSanctionTarget(null)}>{mt('sb_common_cancel', 'انصراف', 'Cancel')}</Button>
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
            {mt('sb_sanctions_confirm_sanction_btn', 'تأیید و تحریم کشور', 'Confirm Sanction')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Manual Rule Dialog */}
      <Dialog open={ruleDialogOpen} onClose={() => setRuleDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{mt('sb_sanctions_dialog_add_rule', 'ثبت قانون محدودسازی جدید', 'Add Restriction Rule')}</DialogTitle>
        <form onSubmit={handleSaveRule}>
          <DialogContent dividers>
            <Stack spacing={2}>
              <SayyehBanSelect
                label={mt('sb_sanctions_rule_type', 'نوع قانون', 'Rule Type')}
                value={ruleForm.ruleType}
                languageCode={lang}
                searchable={false}
                options={[
                  { value: 'Country', label: 'Country' },
                  { value: 'IP', label: 'IP' },
                  { value: 'Range', label: 'Range' },
                ]}
                onChange={(v) => setRuleForm((p) => ({ ...p, ruleType: String(v || 'Country') }))}
              />

              <TextField
                required
                size="small"
                label={mt('sb_sanctions_col_rule_name', 'عنوان قانون', 'Rule Name')}
                value={ruleForm.ruleName}
                onChange={(e) => setRuleForm((p) => ({ ...p, ruleName: e.target.value }))}
              />

              {ruleForm.ruleType === 'Country' && (
                <SayyehBanSelect<CountrySanctionItem>
                  required
                  label={mt('sb_sanctions_country_code_label', 'کشور (جستجو در کش و دیتابیس)', 'Country (Searchable)')}
                  value={ruleForm.countryCode}
                  languageCode={lang}
                  options={countriesData.items}
                  getOptionValue={(c) => c.countryCode}
                  getOptionLabel={(c) => `${c.countryCode} — ${isFa ? c.faName || c.enName : c.enName}`}
                  getOptionSearchText={(c) => `${c.countryCode} ${c.faName} ${c.enName} ${c.countryNameId}`}
                  renderValueIcon={(c) => <LanguageFlag countryCode={c.countryCode} size={16} />}
                  renderOptionContent={(c) => (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', width: '100%' }}>
                      <LanguageFlag countryCode={c.countryCode} size={18} />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {isFa ? c.faName || c.enName : c.enName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
                        ({c.countryCode})
                      </Typography>
                    </Stack>
                  )}
                  onRemoteSearch={searchCountriesRemote}
                  onChange={(v) => setRuleForm((p) => ({ ...p, countryCode: String(v || '').toUpperCase() }))}
                />
              )}

              {ruleForm.ruleType === 'IP' && (
                <SayyehBanSmartTextBox
                  required
                  inputType="IP"
                  size="small"
                  languageCode={lang}
                  label="IPv4 / IPv6"
                  value={ruleForm.ipAddress}
                  onChange={(e) => setRuleForm((p) => ({ ...p, ipAddress: e.target.value }))}
                />
              )}

              {ruleForm.ruleType === 'Range' && (
                <Stack direction="row" spacing={1.5}>
                  <SayyehBanSmartTextBox
                    required
                    fullWidth
                    inputType="IP"
                    size="small"
                    languageCode={lang}
                    label="Start IP"
                    value={ruleForm.startIP}
                    onChange={(e) => setRuleForm((p) => ({ ...p, startIP: e.target.value }))}
                  />
                  <SayyehBanSmartTextBox
                    required
                    fullWidth
                    inputType="IP"
                    size="small"
                    languageCode={lang}
                    label="End IP"
                    value={ruleForm.endIP}
                    onChange={(e) => setRuleForm((p) => ({ ...p, endIP: e.target.value }))}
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
                label={mt('sb_sanctions_whitelist_label', 'استثنای مجاز (Whitelist) باشد', 'Allow (Whitelist)')}
              />

              <TextField
                size="small"
                multiline
                rows={2}
                label={mt('sb_sanctions_reason_note_label', 'توضیح / دلیل', 'Reason')}
                value={ruleForm.reason}
                onChange={(e) => setRuleForm((p) => ({ ...p, reason: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRuleDialogOpen(false)}>{mt('sb_common_cancel', 'انصراف', 'Cancel')}</Button>
            <Button type="submit" variant="contained" disabled={loading}>
              {mt('sb_sanctions_save_rule_btn', 'ذخیره قانون', 'Save Rule')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      {/* Rules Trash / Recycle Bin Dialog */}
      <Dialog open={ruleTrashOpen} onClose={() => setRuleTrashOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <DeleteSweepRoundedIcon color="warning" />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {mt('sb_trash_rules_title', 'سطل آشغال قوانین محدودیت IP', 'Restriction Rules Trash')}
            </Typography>
            <Chip size="small" color="warning" variant="outlined" label={ruleTrashData.totalCount} />
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              size="small"
              fullWidth
              placeholder={mt('sb_trash_search_placeholder', 'جستجو در سطل آشغال...', 'Search trash...')}
              value={ruleTrashSearch}
              onChange={(e) => setRuleTrashSearch(e.target.value)}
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
            {ruleTrashLoading && <LinearProgress sx={{ borderRadius: 1 }} />}
            {ruleTrashData.items.length === 0 && !ruleTrashLoading ? (
              <Alert severity="info">{mt('sb_trash_empty', 'سطل آشغال خالی است.', 'Trash is empty.')}</Alert>
            ) : (
              <TableContainer sx={{ maxHeight: 380 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>{mt('sb_sanctions_col_rule_name', 'عنوان قانون', 'Rule Name')}</TableCell>
                      <TableCell>{mt('sb_sanctions_col_target', 'هدف', 'Target')}</TableCell>
                      <TableCell align="center">{mt('sb_sanctions_col_action', 'عملیات', 'Actions')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {ruleTrashData.items.map((r) => (
                      <TableRow key={r.restrictionID} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{r.ruleName}</Typography>
                          <Typography variant="caption" color="text.secondary">{r.ruleType}</Typography>
                        </TableCell>
                        <TableCell sx={{ fontFamily: MONO_FONT }}>
                          {r.countryCode || r.ipAddress || `${r.startIP || ''} - ${r.endIP || ''}`}
                        </TableCell>
                        <TableCell align="center">
                          <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'center' }}>
                            <Tooltip title={mt('sb_trash_restore', 'بازیابی', 'Restore')}>
                              <IconButton size="small" color="success" onClick={() => handleRestoreRule(r.restrictionID)}>
                                <RestoreFromTrashRoundedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title={mt('sb_trash_permanent_delete', 'حذف دائمی', 'Permanent Delete')}>
                              <IconButton size="small" color="error" onClick={() => handlePermanentDeleteRule(r.restrictionID)}>
                                <DeleteForeverRoundedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            <SayyehBanPagination
              totalCount={ruleTrashData.totalCount}
              page={ruleTrashPage}
              pageSize={ruleTrashSize}
              onPageChange={setRuleTrashPage}
              onPageSizeChange={(sz) => {
                setRuleTrashSize(sz);
                setRuleTrashPage(1);
              }}
              languageCode={lang}
              disabled={ruleTrashLoading}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRuleTrashOpen(false)}>{mt('sb_common_close', 'بستن', 'Close')}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};

export default CountryIpSanctionsManager;
