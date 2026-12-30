import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import BarChartRoundedIcon from '@mui/icons-material/BarChartRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import FlagRoundedIcon from '@mui/icons-material/FlagRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded';
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import { toNativeDigits } from '../converters/stringExtensions';
import { IpServiceApiConfig, requestIpApi } from './ipApiClient';
import { formatGroupedCount, useMuiTranslator } from './muiI18n';
import { MONO_FONT } from './theme';
import { SayyehBanSelect } from './SayyehBanSelect';
import type { SiteVisitsSummaryResponse, WebsiteSummaryItem } from './SiteVisitAnalytics';

export interface SiteVisitContentStatItem {
  label: string;
  value: number | string;
}

export interface SiteVisitContentStatsSection {
  title?: string;
  items: SiteVisitContentStatItem[];
}

export interface CurrentVisitorProfile {
  publicIP: string;
  browser: string;
  browserVersion?: string | null;
  os: string;
  deviceType: string;
  userAgentString?: string | null;
  softwareCode?: string | null;
}

export interface SiteVisitStatsWidgetProps extends IpServiceApiConfig {
  /** Unique website / service key (e.g. "react-api-calendar"). Used internally when fetching stats from API_IP_Addresses. */
  siteName: string;
  /** Show the site selector dropdown from API_IP_Addresses (default: false so public widget stays clean). */
  allowSiteSelector?: boolean;
  /** Show the site key label/badge publicly (default: false). */
  showSiteKey?: boolean;
  /** Optional logged-in user identifier; displays ONLY this user's own IP, Browser & User-Agent when logged in. */
  userId?: string | null;
  /** Optional logged-in user display name shown in the compact user badge. */
  userName?: string | null;
  /** When true, displays a compact button to jump to the Admin-only full analytics view. */
  isAdmin?: boolean;
  /** Optional handler invoked when Admin clicks the full analytics button. */
  onOpenAdminAnalytics?: () => void;
  /**
   * Layout mode:
   * - 'sidebar': compact vertical card beside content (matching classic Image 2 layout).
   * - 'footer': responsive multi-column bar below the site on desktop, vertical card on mobile.
   */
  placement?: 'sidebar' | 'footer';
  /** Optional content statistics section (e.g. total posts / comments / occasions). */
  contentStats?: SiteVisitContentStatsSection | null;
  /** Show the logged-in user's personal visit count, IP & User-Agent (default: true). */
  showUserPersonalStats?: boolean;
  /** Show monthly / yearly / total rows below daily / weekly (default: true). */
  showExtendedPeriods?: boolean;
  /** Optional language code ('fa' | 'en' | ...). */
  languageCode?: string;
  /** Custom widget header title (defaults to localized "Site Statistics"). */
  title?: string;
  /** Optional auto-refresh interval in milliseconds (disabled by default). */
  refreshIntervalMs?: number;
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

interface StatRowItem {
  key: string;
  label: string;
  value: number | string;
  highlightColor?: string;
  liveDot?: boolean;
  isText?: boolean;
  mono?: boolean;
  ltr?: boolean;
}

function parseClientUaFallback(): Omit<CurrentVisitorProfile, 'publicIP'> {
  if (typeof navigator === 'undefined') {
    return { browser: 'Unknown', os: 'Unknown', deviceType: 'Desktop', userAgentString: null };
  }
  const ua = navigator.userAgent || '';
  const browser =
    /Edg\/([\d.]+)/i.test(ua)
      ? 'Edge'
      : /OPR\/([\d.]+)/i.test(ua) || /Opera/i.test(ua)
        ? 'Opera'
        : /Chrome\/([\d.]+)/i.test(ua)
          ? 'Chrome'
          : /Firefox\/([\d.]+)/i.test(ua)
            ? 'Firefox'
            : /Safari\/([\d.]+)/i.test(ua) && !/Chrome/i.test(ua)
              ? 'Safari'
              : 'Browser';
  const verMatch =
    ua.match(/(?:Edg|OPR|Chrome|Firefox|Version)\/(\d+)/i);
  const os = /Windows NT 10/i.test(ua)
    ? 'Windows 10/11'
    : /Windows/i.test(ua)
      ? 'Windows'
      : /Android/i.test(ua)
        ? 'Android'
        : /iPhone|iPad/i.test(ua)
          ? 'iOS'
          : /Mac OS X/i.test(ua)
            ? 'macOS'
            : /Linux/i.test(ua)
              ? 'Linux'
              : 'Unknown';
  const deviceType = /Mobile|Android|iPhone/i.test(ua)
    ? 'Mobile'
    : /Tablet|iPad/i.test(ua)
      ? 'Tablet'
      : 'Desktop';
  return {
    browser,
    browserVersion: verMatch?.[1] || null,
    os,
    deviceType,
    userAgentString: ua || null,
  };
}

async function detectClientPublicIp(fetcher?: typeof fetch): Promise<string | null> {
  const fetchFn = fetcher || (typeof fetch !== 'undefined' ? fetch : null);
  if (!fetchFn) return null;
  const tryUrl = async (url: string) => {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 3000) : null;
    try {
      const res = await fetchFn(url, { signal: ctrl?.signal });
      if (!res.ok) return null;
      const json = await res.json();
      return typeof json?.ip === 'string' && json.ip.trim() ? json.ip.trim() : null;
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
  return (await tryUrl('https://ipwho.is/')) || (await tryUrl('https://api64.ipify.org?format=json'));
}

/**
 * Simple Website Visit Statistics widget (Image 2 style).
 * - Fetches site list & summary stats directly from API_IP_Addresses.
 * - Displays Daily, Yesterday, Weekly, Monthly & Yearly stats.
 * - Shows ONLY the logged-in user's own IP, Browser & User-Agent (never other visitors' data).
 */
export const SiteVisitStatsWidget: React.FC<SiteVisitStatsWidgetProps> = ({
  siteName,
  allowSiteSelector = false,
  showSiteKey = false,
  userId,
  userName,
  isAdmin = false,
  onOpenAdminAnalytics,
  placement = 'sidebar',
  contentStats,
  showUserPersonalStats = true,
  showExtendedPeriods = true,
  apiBaseUrl = '/ip/api/v1',
  token,
  headers,
  fetcher,
  languageCode,
  title,
  refreshIntervalMs,
  onError,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang, isFa, mt } = useMuiTranslator(
    languageCode,
    theme.direction === 'rtl' ? 'rtl' : 'ltr'
  );

  const apiConfig: IpServiceApiConfig = { apiBaseUrl, token, headers, fetcher };

  const [selectedSite, setSelectedSite] = useState<string>(siteName || 'ALL');
  const [websites, setWebsites] = useState<WebsiteSummaryItem[]>([]);
  const [summaryData, setSummaryData] = useState<SiteVisitsSummaryResponse | null>(null);
  const [currentVisitor, setCurrentVisitor] = useState<CurrentVisitorProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cleanUserId = (userId || '').trim();
  const isLoggedIn = Boolean(cleanUserId);

  useEffect(() => {
    if (siteName !== undefined) {
      setSelectedSite(siteName || 'ALL');
    }
  }, [siteName]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const sitesPromise = allowSiteSelector
        ? requestIpApi<WebsiteSummaryItem[]>(
            apiConfig,
            '/SiteVisits/GetWebsites',
            { query: { languageCode: lang } }
          ).catch(() => [])
        : Promise.resolve<WebsiteSummaryItem[]>([]);

      const summaryPromise = requestIpApi<SiteVisitsSummaryResponse>(
        apiConfig,
        '/SiteVisits/GetSummary',
        {
          query: {
            softwareCode: selectedSite,
            languageCode: lang,
            userId: cleanUserId || undefined,
          },
        }
      );

      const [sitesRes, sumRes] = await Promise.all([sitesPromise, summaryPromise]);
      setWebsites(Array.isArray(sitesRes) ? sitesRes : []);
      setSummaryData(sumRes);

      if (showUserPersonalStats) {
        const publicIp = await detectClientPublicIp(fetcher);
        try {
          const visitorRes = await requestIpApi<CurrentVisitorProfile>(
            apiConfig,
            '/SiteVisits/GetCurrentVisitor',
            {
              query: {
                softwareCode: selectedSite,
                publicIp: publicIp || undefined,
              },
            }
          );
          setCurrentVisitor(visitorRes);
        } catch {
          const fb = parseClientUaFallback();
          setCurrentVisitor({
            publicIP: publicIp || '—',
            ...fb,
            softwareCode: selectedSite,
          });
        }
      } else {
        setCurrentVisitor(null);
      }
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load site statistics');
      setErrorMsg(e.message);
      onError?.(e);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, lang, selectedSite, cleanUserId, allowSiteSelector, showUserPersonalStats]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!refreshIntervalMs || refreshIntervalMs < 5000) return;
    const timer = setInterval(loadAll, refreshIntervalMs);
    return () => clearInterval(timer);
  }, [refreshIntervalMs, loadAll]);

  const formatStatVal = (row: StatRowItem) => {
    if (row.isText) return String(row.value ?? '—');
    if (typeof row.value === 'string' && Number.isNaN(Number(row.value))) return row.value;
    const grouped = formatGroupedCount(row.value ?? 0);
    return isFa ? toNativeDigits(grouped, 'fa') : grouped;
  };

  const s = summaryData?.summary;
  const totalUsersCount =
    (s?.uniqueUsers ?? 0) > 0 ? s!.uniqueUsers! : (s?.uniqueIPs ?? 0);
  const onlineUsersCount = s?.onlineUsers ?? 0;

  const userRows: StatRowItem[] = [
    {
      key: 'total_users',
      label: mt('sb_visits_total_users', 'کل کاربران', 'Total Users'),
      value: totalUsersCount,
    },
    {
      key: 'online_users',
      label: mt('sb_visits_online_users', 'افراد آنلاین', 'Online Users'),
      value: onlineUsersCount,
      liveDot: true,
      highlightColor: theme.palette.success.main,
    },
    ...(showUserPersonalStats && isLoggedIn
      ? [
          {
            key: 'user_visits',
            label: mt('sb_visits_your_visits', 'بازدیدهای شما', 'Your Visits'),
            value: s?.userTotalVisits ?? 0,
            highlightColor: theme.palette.primary.main,
          },
        ]
      : []),
  ];

  const myIdentityRows: StatRowItem[] =
    showUserPersonalStats
      ? [
          ...(isLoggedIn
            ? [
                {
                  key: 'my_username',
                  label: mt('sb_visits_my_username', 'نام کاربر', 'Username'),
                  value: (userName || cleanUserId) || '—',
                  isText: true,
                  highlightColor: theme.palette.primary.main,
                },
              ]
            : []),
          {
            key: 'my_ip',
            label: mt('sb_visits_my_ip', 'آدرس IP شما', 'Your IP Address'),
            value: currentVisitor?.publicIP || '—',
            isText: true,
            mono: true,
            ltr: true,
          },
          {
            key: 'my_browser',
            label: mt('sb_visits_my_browser', 'مرورگر / دستگاه شما', 'Your Browser & OS'),
            value: currentVisitor
              ? `${currentVisitor.browser}${currentVisitor.browserVersion ? ` ${currentVisitor.browserVersion}` : ''} · ${[currentVisitor.os, currentVisitor.deviceType].filter(Boolean).join(' · ')}`
              : '—',
            isText: true,
            ltr: true,
          },
          {
            key: 'my_ua',
            label: mt('sb_visits_my_ua', 'User-Agent شما', 'Your User-Agent'),
            value: currentVisitor?.userAgentString || '—',
            isText: true,
            mono: true,
            ltr: true,
          },
        ]
      : [];

  const visitRows: StatRowItem[] = [
    {
      key: 'today_visits',
      label: mt('sb_visits_today_visits', 'بازدید امروز', "Today's Visits"),
      value: s?.dailyVisits ?? 0,
    },
    {
      key: 'today_google',
      label: mt('sb_visits_today_google', 'گوگل امروز', 'Google Today'),
      value: s?.todayGoogleVisits ?? 0,
    },
    {
      key: 'today_ips',
      label: mt('sb_visits_today_ips', 'آی پی امروز', "Today's IPs"),
      value: s?.todayUniqueIPs ?? 0,
    },
    {
      key: 'yesterday_visits',
      label: mt('sb_visits_yesterday_visits', 'بازدید دیروز', "Yesterday's Visits"),
      value: s?.yesterdayVisits ?? 0,
    },
    {
      key: 'yesterday_google',
      label: mt('sb_visits_yesterday_google', 'گوگل دیروز', 'Google Yesterday'),
      value: s?.yesterdayGoogleVisits ?? 0,
    },
    {
      key: 'yesterday_ips',
      label: mt('sb_visits_yesterday_ips', 'آی پی دیروز', "Yesterday's IPs"),
      value: s?.yesterdayUniqueIPs ?? 0,
    },
    {
      key: 'weekly_visits',
      label: mt('sb_visits_weekly_visits', 'بازدید هفتگی', 'Weekly Visits'),
      value: s?.weeklyVisits ?? 0,
    },
    ...(showExtendedPeriods
      ? [
          {
            key: 'monthly_visits',
            label: mt('sb_visits_monthly', 'بازدید ماهانه (۳۰ روز)', 'Monthly Visits'),
            value: s?.monthlyVisits ?? 0,
          },
          {
            key: 'yearly_visits',
            label: mt('sb_visits_yearly', 'بازدید سالیانه (۳۶۵ روز)', 'Yearly Visits'),
            value: s?.yearlyVisits ?? 0,
          },
        ]
      : []),
  ];

  const renderSection = (
    sectionTitle: string,
    icon: React.ReactNode,
    rows: StatRowItem[],
    footerHint?: React.ReactNode
  ) => (
    <Box sx={{ minWidth: 0 }}>
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: 'center',
          py: 0.9,
          px: 1.75,
          borderBottom: `1px dashed ${theme.palette.divider}`,
          bgcolor: isDark
            ? alpha(theme.palette.warning.main, 0.06)
            : alpha(theme.palette.warning.main, 0.04),
        }}
      >
        <Box sx={{ display: 'inline-flex', color: '#f59e0b', flexShrink: 0 }}>
          {icon}
        </Box>
        <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.86rem' }}>
          {sectionTitle}
        </Typography>
      </Stack>

      {rows.map((row, idx) => (
        <Stack
          key={row.key}
          direction="row"
          spacing={1}
          useFlexGap
          sx={{
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: row.isText ? 'wrap' : 'nowrap',
            py: 0.85,
            px: 1.75,
            borderBottom:
              idx === rows.length - 1 && !footerHint
                ? 'none'
                : `1px dashed ${theme.palette.divider}`,
          }}
        >
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0, flexShrink: 0 }}>
            {row.liveDot && (
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: 'success.main',
                  flexShrink: 0,
                  boxShadow: `0 0 0 3px ${alpha(theme.palette.success.main, 0.22)}`,
                }}
              />
            )}
            <Typography
              variant="body2"
              sx={{ color: 'text.primary', fontWeight: 500, fontSize: '0.84rem' }}
            >
              {row.label} :
            </Typography>
          </Stack>
          <Typography
            variant="body2"
            dir={row.ltr ? 'ltr' : undefined}
            sx={{
              fontWeight: 800,
              color: row.highlightColor || 'text.primary',
              fontSize: row.mono ? '0.78rem' : '0.86rem',
              fontFamily: row.mono ? MONO_FONT : undefined,
              minWidth: 0,
              maxWidth: '100%',
              overflowWrap: 'anywhere',
              textAlign: row.ltr ? 'left' : 'end',
            }}
          >
            {formatStatVal(row)}
          </Typography>
        </Stack>
      ))}
      {footerHint}
    </Box>
  );

  const isFooter = placement === 'footer';
  const hasContentStats = Boolean(contentStats?.items && contentStats.items.length > 0);
  const displayUser = (userName || cleanUserId || '').trim();
  const columnCount =
    (hasContentStats ? 1 : 0) + (showUserPersonalStats ? 1 : 0) + 2;

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        overflow: 'hidden',
        bgcolor: 'background.paper',
        boxShadow: isDark
          ? `0 8px 24px ${alpha('#020617', 0.4)}`
          : `0 4px 16px ${alpha('#0F172A', 0.08)}`,
        width: '100%',
      }}
    >
      {/* Header Bar */}
      <Stack
        direction="row"
        spacing={1}
        sx={{
          px: 1.75,
          py: 1.1,
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
          background: isDark
            ? `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.primary.main})`
            : 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
          color: '#FFFFFF',
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              bgcolor: '#fbbf24',
              color: '#1e293b',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            }}
          >
            <BarChartRoundedIcon fontSize="small" />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{ fontWeight: 800, lineHeight: 1.2, fontSize: '0.95rem' }}
            >
              {title || mt('sb_visits_widget_title', 'آمار سایت', 'Site Statistics')}
            </Typography>
            {showSiteKey && (
              <Typography
                variant="caption"
                noWrap
                sx={{ opacity: 0.9, display: 'block', fontSize: '0.72rem' }}
              >
                {`${mt('sb_visits_site_key', 'کلید سایت', 'Site Key')}: ${s?.softwareName || s?.softwareCode || selectedSite}`}
              </Typography>
            )}
          </Box>
        </Stack>

        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Chip
            size="small"
            icon={<PersonRoundedIcon sx={{ color: '#fff !important', fontSize: 15 }} />}
            label={
              displayUser
                ? displayUser
                : mt('sb_visits_guest_user', 'کاربر مهمان', 'Guest')
            }
            sx={{
              bgcolor: 'rgba(255,255,255,0.16)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.72rem',
              maxWidth: 160,
            }}
          />
          {isAdmin && onOpenAdminAnalytics && (
            <Tooltip
              title={mt(
                'sb_visits_admin_panel_btn',
                'آمار پیشرفته مدیر',
                'Admin Analytics'
              )}
            >
              <Button
                size="small"
                variant="contained"
                onClick={onOpenAdminAnalytics}
                startIcon={<AdminPanelSettingsRoundedIcon sx={{ fontSize: 16 }} />}
                sx={{
                  bgcolor: '#fbbf24',
                  color: '#0f172a',
                  fontWeight: 800,
                  fontSize: '0.72rem',
                  py: 0.35,
                  px: 1,
                  minWidth: 0,
                  '&:hover': { bgcolor: '#f59e0b' },
                }}
              >
                {mt('sb_visits_admin_panel_btn', 'پنل مدیر', 'Admin')}
              </Button>
            </Tooltip>
          )}
          <Tooltip title={mt('sb_visits_refresh', 'بروزرسانی', 'Refresh')}>
            <IconButton
              size="small"
              onClick={loadAll}
              disabled={loading}
              sx={{ color: '#fff' }}
            >
              <RefreshRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      {/* Site Key & Services Selector from API_IP_Addresses (hidden by default for public view) */}
      {(allowSiteSelector || showSiteKey) && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{
            px: 1.75,
            py: 1,
            alignItems: { xs: 'stretch', sm: 'center' },
            justifyContent: 'space-between',
            borderBottom: `1px solid ${theme.palette.divider}`,
            bgcolor: isDark
              ? alpha(theme.palette.primary.main, 0.05)
              : alpha(theme.palette.primary.main, 0.025),
          }}
        >
          {showSiteKey && (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Chip
                size="small"
                color="primary"
                variant="outlined"
                icon={<LanguageRoundedIcon />}
                label={`${mt('sb_visits_site_key', 'کلید سایت', 'Site Key')}: ${s?.softwareCode || selectedSite}`}
              />
            </Stack>
          )}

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
                const res = await requestIpApi<WebsiteSummaryItem[]>(
                  apiConfig,
                  '/SiteVisits/GetWebsites',
                  { query: { languageCode: lang, searchText: q || undefined } }
                );
                return Array.isArray(res) ? res : [];
              }}
              onChange={(val) => setSelectedSite(val ? String(val) : 'ALL')}
              sx={{ minWidth: { xs: '100%', sm: 230 } }}
            />
          )}
        </Stack>
      )}

      {loading && <LinearProgress sx={{ height: 2 }} />}
      {errorMsg && (
        <Alert severity="warning" sx={{ borderRadius: 0, py: 0.5 }}>
          {errorMsg}
        </Alert>
      )}

      {/* Body */}
      <Box
        sx={
          isFooter
            ? {
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  md: columnCount >= 3 ? 'repeat(3, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))',
                },
                '& > *': {
                  borderBottom: `1px solid ${theme.palette.divider}`,
                  borderInlineEnd: { md: `1px solid ${theme.palette.divider}` },
                },
              }
            : {
                display: 'flex',
                flexDirection: 'column',
                '& > *:not(:last-child)': {
                  borderBottom: `1px solid ${theme.palette.divider}`,
                },
              }
        }
      >
        {hasContentStats &&
          renderSection(
            contentStats!.title ||
              mt('sb_visits_content_stats', 'آمار مطالب', 'Content Statistics'),
            <EditRoundedIcon fontSize="small" />,
            contentStats!.items.map((item, idx) => ({
              key: `content-${idx}`,
              label: item.label,
              value: item.value,
            }))
          )}

        {renderSection(
          mt('sb_visits_user_stats', 'آمار کاربران', 'User Statistics'),
          <GroupsRoundedIcon fontSize="small" />,
          userRows
        )}

        {showUserPersonalStats &&
          renderSection(
            mt('sb_visits_my_info_section', 'مشخصات شما (فقط خود شما)', 'Your Session Info'),
            <DevicesRoundedIcon fontSize="small" />,
            myIdentityRows
          )}

        {renderSection(
          mt('sb_visits_visit_stats', 'آمار بازدید', 'Visit Statistics'),
          <FlagRoundedIcon fontSize="small" />,
          visitRows
        )}
      </Box>
    </Paper>
  );
};

export default SiteVisitStatsWidget;
