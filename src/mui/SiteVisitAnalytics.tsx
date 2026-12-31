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
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import PublicRoundedIcon from '@mui/icons-material/PublicRounded';
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded';
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded';
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import DateRangeRoundedIcon from '@mui/icons-material/DateRangeRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import EventNoteRoundedIcon from '@mui/icons-material/EventNoteRounded';
import AddTaskRoundedIcon from '@mui/icons-material/AddTaskRounded';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '../utilities/pager';
import { formatDateTime } from '../dateTime/localeDateTime';
import { MONO_FONT } from './theme';
import { SayyehBanDataColumn, SayyehBanDataGrid } from './SayyehBanDataGrid';
import { SayyehBanSelect } from './SayyehBanSelect';
import { SiteVisitStatsWidget } from './SiteVisitStatsWidget';
import {
  IpServiceApiConfig,
  renderCountryFlagBadge,
  requestIpApi,
} from './ipApiClient';
import { useMuiTranslator } from './muiI18n';

export interface WebsiteSummaryItem {
  softwareID: number;
  softwareCode: string;
  softwareName: string;
  totalVisits: number;
  uniqueIPs: number;
  lastVisitAt?: string | null;
}

export interface SiteVisitsSummaryResponse {
  summary: {
    softwareID?: number | null;
    softwareCode: string;
    softwareName: string;
    dailyVisits: number;
    weeklyVisits: number;
    monthlyVisits: number;
    yearlyVisits: number;
    totalVisits: number;
    uniqueIPs: number;
    uniqueBrowsers: number;
    blockedIPsCount: number;
    lastVisitAt?: string | null;
    onlineUsers?: number;
    uniqueUsers?: number;
    todayUniqueIPs?: number;
    yesterdayVisits?: number;
    yesterdayUniqueIPs?: number;
    todayGoogleVisits?: number;
    yesterdayGoogleVisits?: number;
    userTotalVisits?: number;
    userDailyVisits?: number;
    userWeeklyVisits?: number;
    userLastVisitAt?: string | null;
  };
  browsers: Array<{
    browser: string;
    os: string;
    deviceType: string;
    clientPlatform: string;
    visitCount: number;
    uniqueIPs: number;
  }>;
  countries: Array<{
    countryCode?: string | null;
    countryFaName: string;
    countryEnName: string;
    visitCount: number;
    uniqueIPs: number;
  }>;
}

export interface SiteVisitorItem {
  public_IP: string;
  local_IP?: string | null;
  countryCode?: string | null;
  country?: string | null;
  countryFaName?: string | null;
  city?: string | null;
  region?: string | null;
  isp?: string | null;
  userAgentID: number;
  browser: string;
  browserVersion?: string | null;
  os: string;
  deviceType: string;
  clientPlatform: string;
  userAgentString?: string | null;
  visitCount: number;
  dailyVisits: number;
  weeklyVisits: number;
  monthlyVisits: number;
  yearlyVisits: number;
  firstVisitAt?: string | null;
  lastVisitAt?: string | null;
  riskScore: number;
  riskLevel: string;
  isActive: boolean;
  isVisible: boolean;
  blockReason?: string | null;
}

export interface PagedSiteVisitorsResult {
  items: SiteVisitorItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface SiteVisitorDetailResponse {
  summary: {
    public_IP: string;
    countryCode?: string | null;
    countryFaName?: string | null;
    country?: string | null;
    city?: string | null;
    region?: string | null;
    isp?: string | null;
    totalVisits: number;
    dailyVisits: number;
    weeklyVisits: number;
    monthlyVisits: number;
    yearlyVisits: number;
    distinctUserAgents: number;
    firstVisitAt?: string | null;
    lastVisitAt?: string | null;
    riskScore: number;
    riskLevel: string;
    isActive: boolean;
    isVisible: boolean;
  };
  userAgents: Array<{
    userAgentID: number;
    browser: string;
    browserVersion?: string | null;
    os: string;
    deviceType: string;
    clientPlatform: string;
    userAgentString?: string | null;
    visitCount: number;
    dailyVisits: number;
    weeklyVisits: number;
    monthlyVisits: number;
    yearlyVisits: number;
    firstVisitAt?: string | null;
    lastVisitAt?: string | null;
  }>;
  recentVisits: Array<{
    behaviorLogID: number;
    observedAt: string;
    clientPlatform: string;
    clientTimezoneUTC?: string | null;
    clientLanguage?: string | null;
    browser: string;
    os: string;
    userAgentString?: string | null;
    softwareCode?: string | null;
  }>;
}

export interface SiteVisitAnalyticsProps extends IpServiceApiConfig {
  /** Website key (e.g. "react-api-gateway", "CivilRegistry", or "ALL"). */
  siteName?: string;
  /** Optional logged-in user ID sent when querying/tracking visits. */
  userId?: string | null;
  /** Optional logged-in user display name shown in public summary widget. */
  userName?: string | null;
  /**
   * Role gate: full IP / browser / visitor analytics (Image 3) is Admin-only.
   * When false, renders the public-safe simple SiteVisitStatsWidget (Image 2) instead.
   * Defaults to true when omitted so existing admin pages keep working.
   */
  isAdmin?: boolean;
  /** Layout placement used when rendering the public summary widget for non-admins. */
  placement?: 'sidebar' | 'footer';
  /** Show website selector dropdown to switch between registered sites. Defaults to true. */
  allowSiteSelector?: boolean;
  /** Automatically record a visit ping for `siteName` when mounted. */
  autoTrackVisit?: boolean;
  /** Optional manual track button (disabled by default because visits log automatically on site entry). */
  showManualTrackButton?: boolean;
  /** Optional language code ('fa' | 'en'). */
  languageCode?: string;
  /** Custom title above the widget. */
  title?: string;
  /** Initial rows per page (defaults to 10). */
  initialPageSize?: number;
  /** Page size options (defaults to [10, 25, 50, 100, 150, 200]). */
  pageSizeOptions?: readonly number[];
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Reusable Website Visit Statistics widget powered by API_IP_Addresses SiteVisits endpoints.
 * Displays Daily, Weekly, Monthly & Yearly stats keyed by website name (`siteName`),
 * paged visitor IP / location / browser rows, and per-visitor IP + User-Agent breakdown (Admin-only).
 * Non-admin visitors automatically receive the simplified public SiteVisitStatsWidget.
 */
export const SiteVisitAnalytics: React.FC<SiteVisitAnalyticsProps> = ({
  siteName,
  userId,
  userName,
  isAdmin = true,
  placement = 'sidebar',
  allowSiteSelector = false,
  autoTrackVisit = true,
  showManualTrackButton = false,
  apiBaseUrl = '/ip/api/v1',
  token,
  headers,
  fetcher,
  languageCode,
  title,
  initialPageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onError,
}) => {
  const theme = useTheme();
  const { lang, isFa, mt } = useMuiTranslator(
    languageCode,
    theme.direction === 'rtl' ? 'rtl' : 'ltr'
  );

  const apiConfig: IpServiceApiConfig = { apiBaseUrl, token, headers, fetcher };

  const [selectedSite, setSelectedSite] = useState<string>(siteName || 'ALL');
  const [websites, setWebsites] = useState<WebsiteSummaryItem[]>([]);
  const [summaryData, setSummaryData] = useState<SiteVisitsSummaryResponse | null>(null);
  const [visitorsPage, setVisitorsPage] = useState<PagedSiteVisitorsResult>({
    items: [],
    totalCount: 0,
    pageNumber: 1,
    pageSize: initialPageSize,
    totalPages: 0,
  });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [browserFilter, setBrowserFilter] = useState('');

  const [loading, setLoading] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailTarget, setDetailTarget] = useState<SiteVisitorItem | null>(null);
  const [detailData, setDetailData] = useState<SiteVisitorDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (siteName !== undefined) {
      setSelectedSite(siteName || 'ALL');
      setPage(1);
    }
  }, [siteName]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [sitesRes, sumRes, visRes] = await Promise.all([
        requestIpApi<WebsiteSummaryItem[]>(apiConfig, '/SiteVisits/GetWebsites', {
          query: { languageCode: lang },
        }),
        requestIpApi<SiteVisitsSummaryResponse>(apiConfig, '/SiteVisits/GetSummary', {
          query: { softwareCode: selectedSite, languageCode: lang, userId: userId || undefined },
        }),
        requestIpApi<PagedSiteVisitorsResult>(apiConfig, '/SiteVisits/GetVisitorsPaged', {
          query: {
            softwareCode: selectedSite,
            pageNumber: page,
            pageSize,
            searchText: debouncedSearch || undefined,
            countryCode: countryFilter || undefined,
            browser: browserFilter || undefined,
          },
        }),
      ]);
      setWebsites(Array.isArray(sitesRes) ? sitesRes : []);
      setSummaryData(sumRes);
      setVisitorsPage(
        visRes || { items: [], totalCount: 0, pageNumber: page, pageSize, totalPages: 0 }
      );
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load site visits');
      setErrorMsg(e.message);
      onError?.(e);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, apiBaseUrl, token, lang, selectedSite, userId, page, pageSize, debouncedSearch, countryFilter, browserFilter]);

  useEffect(() => {
    if (!isAdmin || !autoTrackVisit || !siteName || siteName.toUpperCase() === 'ALL') return;
    let cancelled = false;
    requestIpApi(apiConfig, '/SiteVisits/Track', {
      method: 'POST',
      body: {
        softwareCode: siteName,
        userID: userId || undefined,
        clientPlatform: 'Web',
        clientLanguage: typeof navigator !== 'undefined' ? navigator.language : lang,
        referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
      },
    })
      .then(() => {
        if (!cancelled) loadAll();
      })
      .catch(() => {
        /* ignore background auto-track errors */
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, autoTrackVisit, siteName, userId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleTrackCurrentVisit = async () => {
    const targetCode = selectedSite === 'ALL' ? siteName || 'DefaultSite' : selectedSite;
    setTracking(true);
    try {
      await requestIpApi(apiConfig, '/SiteVisits/Track', {
        method: 'POST',
        body: {
          softwareCode: targetCode,
          userID: userId || undefined,
          clientPlatform: 'Web',
          clientLanguage: typeof navigator !== 'undefined' ? navigator.language : lang,
          referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        },
      });
      await loadAll();
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Track failed');
      setErrorMsg(e.message);
      onError?.(e);
    } finally {
      setTracking(false);
    }
  };

  const openVisitorDetail = async (row: SiteVisitorItem) => {
    setDetailTarget(row);
    setDetailData(null);
    setDetailLoading(true);
    try {
      const res = await requestIpApi<SiteVisitorDetailResponse>(
        apiConfig,
        '/SiteVisits/GetVisitorDetail',
        {
          query: {
            softwareCode: selectedSite,
            publicIp: row.public_IP,
          },
        }
      );
      setDetailData(res);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load visitor detail');
      setErrorMsg(e.message);
      onError?.(e);
    } finally {
      setDetailLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <SiteVisitStatsWidget
        siteName={siteName || 'ALL'}
        userId={userId}
        userName={userName}
        isAdmin={false}
        placement={placement}
        apiBaseUrl={apiBaseUrl}
        token={token}
        headers={headers}
        fetcher={fetcher}
        languageCode={languageCode}
        title={title}
        onError={onError}
      />
    );
  }

  const s = summaryData?.summary;
  const visitorColumns: SayyehBanDataColumn<SiteVisitorItem>[] = [
    {
      key: 'public_IP',
      header: mt('sb_visits_col_ip', 'آدرس IP', 'IP Address'),
      getExportValue: (row) => row.public_IP,
      render: (row) => (
        <Box>
          <Typography sx={{ fontFamily: MONO_FONT, fontWeight: 700, fontSize: '0.82rem' }}>
            {row.public_IP}
          </Typography>
          {row.local_IP && (
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
              Local: {row.local_IP}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      key: 'country',
      header: mt('sb_visits_col_location', 'موقعیت جغرافیایی', 'Location'),
      getExportValue: (row) =>
        `${(isFa ? row.countryFaName : row.country) || row.country || ''}${row.city ? ` - ${row.city}` : ''}`,
      render: (row) => (
        <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
          {renderCountryFlagBadge(row.countryCode, row.country)}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {(isFa ? row.countryFaName : row.country) || row.country || '—'}
              {row.city ? ` · ${row.city}` : ''}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {row.isp || row.region || '—'}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      key: 'browser',
      header: mt('sb_visits_col_browser', 'مرورگر / سیستم‌عامل / دستگاه', 'Browser & OS'),
      getExportValue: (row) =>
        `${row.browser}${row.browserVersion ? ` ${row.browserVersion}` : ''} (${[row.os, row.deviceType, row.clientPlatform].filter(Boolean).join(' / ')})`,
      render: (row) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {row.browser}
            {row.browserVersion ? ` ${row.browserVersion}` : ''}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {[row.os, row.deviceType, row.clientPlatform].filter(Boolean).join(' · ')}
          </Typography>
        </Box>
      ),
    },
    {
      key: 'visitCount',
      header: mt('sb_visits_col_total', 'تعداد بازدید (کل)', 'Total Visits'),
      align: 'center',
      getExportValue: (row) => row.visitCount,
      render: (row) => (
        <Chip size="small" color="primary" label={row.visitCount} sx={{ fontWeight: 700 }} />
      ),
    },
    {
      key: 'dwmy',
      header: mt('sb_visits_col_dwmy', 'روز / هفته / ماه / سال', 'D / W / M / Y'),
      align: 'center',
      getExportValue: (row) =>
        `${row.dailyVisits} / ${row.weeklyVisits} / ${row.monthlyVisits} / ${row.yearlyVisits}`,
      render: (row) => (
        <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
          {`${row.dailyVisits} / ${row.weeklyVisits} / ${row.monthlyVisits} / ${row.yearlyVisits}`}
        </Typography>
      ),
    },
    {
      key: 'lastVisitAt',
      header: mt('sb_visits_col_last_visit', 'آخرین بازدید', 'Last Visit'),
      getExportValue: (row) => (row.lastVisitAt ? formatDateTime(row.lastVisitAt, lang) : ''),
      render: (row) => (
        <Typography variant="caption" color="text.secondary">
          {row.lastVisitAt ? formatDateTime(row.lastVisitAt, lang) : '—'}
        </Typography>
      ),
    },
    {
      key: 'riskLevel',
      header: mt('sb_visits_col_status', 'وضعیت', 'Status'),
      getExportValue: (row) =>
        !row.isActive || !row.isVisible
          ? mt('sb_visits_blocked', 'مسدود', 'Blocked')
          : row.riskLevel || 'Clean',
      render: (row) => (
        <Chip
          size="small"
          color={!row.isActive || !row.isVisible ? 'error' : row.riskScore >= 60 ? 'warning' : 'success'}
          label={
            !row.isActive || !row.isVisible
              ? mt('sb_visits_blocked', 'مسدود', 'Blocked')
              : row.riskLevel || 'Clean'
          }
        />
      ),
    },
    {
      key: 'actions',
      header: mt('sb_visits_col_details', 'جزئیات شخص', 'Details'),
      align: 'center',
      exportable: false,
      render: (row) => (
        <Box onClick={(e) => e.stopPropagation()}>
          <Tooltip title={mt('sb_visits_inspect_tooltip', 'مشاهده جزئیات بازدید برحسب IP و User-Agent', 'Inspect visitor')}>
            <IconButton size="small" color="primary" onClick={() => openVisitorDetail(row)}>
              <VisibilityRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];
  const kpiCards = [
    {
      label: mt('sb_visits_daily', 'بازدید امروز (روزانه)', 'Daily Visits'),
      value: s?.dailyVisits ?? 0,
      color: theme.palette.info.main,
      icon: <CalendarTodayRoundedIcon fontSize="small" />,
    },
    {
      label: mt('sb_visits_weekly', 'بازدید هفتگی (۷ روز)', 'Weekly Visits'),
      value: s?.weeklyVisits ?? 0,
      color: theme.palette.success.main,
      icon: <DateRangeRoundedIcon fontSize="small" />,
    },
    {
      label: mt('sb_visits_monthly', 'بازدید ماهانه (۳۰ روز)', 'Monthly Visits'),
      value: s?.monthlyVisits ?? 0,
      color: theme.palette.warning.main,
      icon: <CalendarMonthRoundedIcon fontSize="small" />,
    },
    {
      label: mt('sb_visits_yearly', 'بازدید سالیانه (۳۶۵ روز)', 'Yearly Visits'),
      value: s?.yearlyVisits ?? 0,
      color: theme.palette.primary.main,
      icon: <EventNoteRoundedIcon fontSize="small" />,
    },
  ];

  return (
    <Stack spacing={2.5}>
      {/* Header & Website Key Selector */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' } }}
      >
        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              {title || mt('sb_visits_title', 'آمار بازدید وب‌سایت و ردیابی IP / مرورگر', 'Website Visit Analytics')}
            </Typography>
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              icon={<LanguageRoundedIcon />}
              label={`${mt('sb_visits_site_key', 'کلید سایت', 'Site Key')}: ${s?.softwareName || selectedSite}`}
            />
            <Chip
              size="small"
              color="secondary"
              variant="outlined"
              label={`${mt('sb_visits_unique_ips', 'IP یکتا', 'Unique IPs')}: ${s?.uniqueIPs ?? 0}`}
            />
          </Stack>
        </Box>

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
          {allowSiteSelector && (
            <SayyehBanSelect<WebsiteSummaryItem>
              label={mt('sb_visits_site_selector', 'نام سایت (کلید آمار)', 'Website Key')}
              value={selectedSite === 'ALL' ? '' : selectedSite}
              languageCode={lang}
              allowEmpty
              emptyLabel={mt('sb_visits_all_sites', 'همه سایت‌ها', 'All Websites')}
              options={
                selectedSite !== 'ALL' && !websites.some((w) => w.softwareCode === selectedSite)
                  ? [
                      ...websites,
                      {
                        softwareID: 0,
                        softwareCode: selectedSite,
                        softwareName: selectedSite,
                        totalVisits: 0,
                        uniqueIPs: 0,
                      },
                    ]
                  : websites
              }
              getOptionValue={(w) => w.softwareCode}
              getOptionLabel={(w) => `${w.softwareName || w.softwareCode} (${w.totalVisits})`}
              getOptionSearchText={(w) => `${w.softwareCode} ${w.softwareName || ''}`}
              onRemoteSearch={async (q) => {
                const res = await requestIpApi<WebsiteSummaryItem[]>(apiConfig, '/SiteVisits/GetWebsites', {
                  query: { languageCode: lang, searchText: q || undefined },
                });
                return Array.isArray(res) ? res : [];
              }}
              onChange={(val) => {
                setSelectedSite(val ? String(val) : 'ALL');
                setPage(1);
              }}
              sx={{ minWidth: 230 }}
            />
          )}

          {showManualTrackButton && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddTaskRoundedIcon />}
              disabled={tracking}
              onClick={handleTrackCurrentVisit}
            >
              {mt('sb_visits_track_me', 'ثبت بازدید من', 'Track My Visit')}
            </Button>
          )}

          <Button
            size="small"
            variant="contained"
            startIcon={<RefreshRoundedIcon />}
            disabled={loading}
            onClick={loadAll}
          >
            {mt('sb_visits_refresh', 'بروزرسانی', 'Refresh')}
          </Button>
        </Stack>
      </Stack>

      {errorMsg && <Alert severity="error">{errorMsg}</Alert>}
      {loading && <LinearProgress sx={{ borderRadius: 2 }} />}

      {/* Daily / Weekly / Monthly / Yearly KPI Cards */}
      <Grid container spacing={2}>
        {kpiCards.map((kpi) => (
          <Grid key={kpi.label} size={{ xs: 6, md: 3 }}>
            <Card
              sx={{
                height: '100%',
                borderColor: alpha(kpi.color, 0.3),
              }}
            >
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.75 }}>
                  <Box
                    sx={{
                      width: 30,
                      height: 30,
                      borderRadius: 2,
                      display: 'grid',
                      placeItems: 'center',
                      bgcolor: alpha(kpi.color, 0.14),
                      color: kpi.color,
                    }}
                  >
                    {kpi.icon}
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {kpi.label}
                  </Typography>
                </Stack>
                <Typography variant="h4" sx={{ fontWeight: 800, color: kpi.color }}>
                  {kpi.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Top Browsers & Countries Quick Chips */}
      {(summaryData?.browsers?.length || summaryData?.countries?.length) ? (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent sx={{ py: 1.5 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                  <DevicesRoundedIcon fontSize="small" color="primary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {mt('sb_visits_top_browsers', 'مرورگرها و دستگاه‌های پربازدید', 'Top Browsers & Devices')}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {(summaryData?.browsers || []).map((b, idx) => (
                    <Chip
                      key={`${b.browser}-${b.os}-${idx}`}
                      size="small"
                      clickable
                      variant={browserFilter === b.browser ? 'filled' : 'outlined'}
                      color={browserFilter === b.browser ? 'primary' : 'default'}
                      label={`${b.browser} (${b.os}) · ${b.visitCount}`}
                      onClick={() => {
                        setBrowserFilter((prev) => (prev === b.browser ? '' : b.browser));
                        setPage(1);
                      }}
                    />
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined">
              <CardContent sx={{ py: 1.5 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                  <PublicRoundedIcon fontSize="small" color="secondary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {mt('sb_visits_top_countries', 'کشورهای بازدیدکننده', 'Top Visitor Countries')}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {(summaryData?.countries || []).map((c, idx) => (
                    <Chip
                      key={`${c.countryCode || 'NA'}-${idx}`}
                      size="small"
                      clickable
                      variant={countryFilter === (c.countryCode || '') ? 'filled' : 'outlined'}
                      color={countryFilter === (c.countryCode || '') ? 'secondary' : 'default'}
                      icon={renderCountryFlagBadge(c.countryCode, c.countryEnName) || undefined}
                      label={`${isFa ? c.countryFaName : c.countryEnName} · ${c.visitCount}`}
                      onClick={() => {
                        if (!c.countryCode) return;
                        setCountryFilter((prev) =>
                          prev === c.countryCode ? '' : c.countryCode || ''
                        );
                        setPage(1);
                      }}
                    />
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      ) : null}

      {/* Visitors Table + Search */}
      <Card>
        <CardContent>
          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                placeholder={mt(
                  'sb_visits_search_placeholder',
                  'جستجو بر اساس IP، شهر، کشور، ISP، مرورگر یا User-Agent...',
                  'Search IP, city, country, ISP, browser...'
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
              <TextField
                fullWidth
                size="small"
                label={mt('sb_visits_filter_country', 'فیلتر کد کشور (مثلاً IR)', 'Country Code')}
                value={countryFilter}
                onChange={(e) => {
                  setCountryFilter(e.target.value.toUpperCase());
                  setPage(1);
                }}
                sx={{ direction: 'ltr' }}
              />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <TextField
                fullWidth
                size="small"
                label={mt('sb_visits_filter_browser', 'فیلتر مرورگر', 'Browser Filter')}
                value={browserFilter}
                onChange={(e) => {
                  setBrowserFilter(e.target.value);
                  setPage(1);
                }}
              />
            </Grid>
          </Grid>

          <SayyehBanDataGrid<SiteVisitorItem>
            rows={visitorsPage.items}
            columns={visitorColumns}
            getRowKey={(row) => `${row.public_IP}-${row.userAgentID}`}
            loading={loading}
            emptyText={mt('sb_visits_empty', 'هنوز بازدیدی برای این سایت ثبت نشده است.', 'No visits recorded for this website yet.')}
            showRowNumbers
            rowNumberOffset={(page - 1) * pageSize}
            enableExcelExport
            excelFileName={`site-visitors-${selectedSite}`}
            excelSheetName="Visitors"
            mobileMode="cards"
            mobileBreakpoint="md"
            onRowClick={(row) => openVisitorDetail(row)}
            languageCode={lang}
            pagination={{
              totalCount: visitorsPage.totalCount,
              page,
              pageSize,
              pageSizeOptions,
              onPageChange: (nextPage) => setPage(nextPage),
              onPageSizeChange: (nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              },
              itemLabel: mt('sb_visits_item_label', 'بازدیدکننده', 'visitors'),
              disabled: loading,
            }}
          />
        </CardContent>
      </Card>

      {/* Visitor Personal Breakdown Dialog (by IP & User-Agent) */}
      <Dialog
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            {renderCountryFlagBadge(detailTarget?.countryCode, detailTarget?.country, 'md')}
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {mt('sb_visits_detail_title', 'جزئیات بازدید شخص:', 'Visitor Details:')}{' '}
              <Box component="span" sx={{ fontFamily: MONO_FONT }}>
                {detailTarget?.public_IP}
              </Box>
            </Typography>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          {detailLoading && <LinearProgress sx={{ mb: 2 }} />}
          {detailData && (
            <Stack spacing={2.5}>
              <Grid container spacing={1.5}>
                {[
                  { label: mt('sb_visits_metric_total', 'کل بازدیدها', 'Total'), val: detailData.summary.totalVisits },
                  { label: mt('sb_visits_metric_daily', 'امروز', 'Daily'), val: detailData.summary.dailyVisits },
                  { label: mt('sb_visits_metric_weekly', 'هفته', 'Weekly'), val: detailData.summary.weeklyVisits },
                  { label: mt('sb_visits_metric_monthly', 'ماه', 'Monthly'), val: detailData.summary.monthlyVisits },
                  { label: mt('sb_visits_metric_yearly', 'سال', 'Yearly'), val: detailData.summary.yearlyVisits },
                  { label: mt('sb_visits_metric_ua', 'تعداد مرورگر/UA', 'User-Agents'), val: detailData.summary.distinctUserAgents },
                ].map((m) => (
                  <Grid key={m.label} size={{ xs: 4, sm: 2 }}>
                    <Card variant="outlined">
                      <CardContent sx={{ p: 1.25, textAlign: 'center' }}>
                        <Typography variant="caption" color="text.secondary">
                          {m.label}
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                          {m.val}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>

              <Divider />

              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {mt('sb_visits_ua_breakdown', 'تفکیک مرورگرها و User-Agentهای استفاده‌شده توسط این IP', 'Visits grouped by User-Agent for this IP')}
              </Typography>
              <SayyehBanDataGrid
                rows={detailData.userAgents}
                getRowKey={(ua) => ua.userAgentID}
                enableExcelExport={false}
                mobileMode="cards"
                mobileBreakpoint="sm"
                languageCode={lang}
                columns={[
                  {
                    key: 'browser',
                    header: mt('sb_visits_ua_col_browser', 'مرورگر', 'Browser'),
                    render: (ua) => (
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {ua.browser} {ua.browserVersion || ''}
                      </Typography>
                    ),
                  },
                  {
                    key: 'os',
                    header: mt('sb_visits_ua_col_os', 'سیستم‌عامل / دستگاه', 'OS / Device'),
                    render: (ua) =>
                      [ua.os, ua.deviceType, ua.clientPlatform].filter(Boolean).join(' · '),
                  },
                  {
                    key: 'visitCount',
                    header: mt('sb_visits_ua_col_visits', 'تعداد بازدید', 'Visits'),
                    align: 'center',
                    render: (ua) => <Chip size="small" color="primary" label={ua.visitCount} />,
                  },
                  {
                    key: 'dwmy',
                    header: mt('sb_visits_ua_col_dwmy', 'روز / هفته / ماه / سال', 'D/W/M/Y'),
                    align: 'center',
                    render: (ua) => (
                      <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
                        {`${ua.dailyVisits}/${ua.weeklyVisits}/${ua.monthlyVisits}/${ua.yearlyVisits}`}
                      </Typography>
                    ),
                  },
                  {
                    key: 'userAgentString',
                    header: 'User-Agent',
                    render: (ua) => (
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: MONO_FONT,
                          fontSize: '0.72rem',
                          maxWidth: { xs: '100%', sm: 260 },
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: { xs: 'normal', sm: 'nowrap' },
                          wordBreak: 'break-all',
                          direction: 'ltr',
                          display: 'block',
                        }}
                        title={ua.userAgentString || ''}
                      >
                        {ua.userAgentString || '—'}
                      </Typography>
                    ),
                  },
                ]}
              />

              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {mt('sb_visits_recent_events', 'تاریخچه آخرین بازدیدها', 'Recent Visit Events')}
              </Typography>
              <Stack spacing={0.75} sx={{ maxHeight: 200, overflowY: 'auto' }}>
                {detailData.recentVisits.map((ev) => (
                  <Stack
                    key={ev.behaviorLogID}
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
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>
                      {ev.softwareCode || selectedSite} · {ev.browser} ({ev.os})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDateTime(ev.observedAt, lang)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailTarget(null)}>
            {mt('sb_common_close', 'بستن', 'Close')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};

export default SiteVisitAnalytics;
