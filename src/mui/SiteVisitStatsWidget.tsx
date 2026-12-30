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
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import { toNativeDigits } from '../converters/stringExtensions';
import { IpServiceApiConfig, requestIpApi } from './ipApiClient';
import { formatGroupedCount, useMuiTranslator } from './muiI18n';
import type { SiteVisitsSummaryResponse } from './SiteVisitAnalytics';

export interface SiteVisitContentStatItem {
  label: string;
  value: number | string;
}

export interface SiteVisitContentStatsSection {
  title?: string;
  items: SiteVisitContentStatItem[];
}

export interface SiteVisitStatsWidgetProps extends IpServiceApiConfig {
  /** Unique website / service key (e.g. "react-api-calendar"). */
  siteName: string;
  /** Optional logged-in user identifier; returns site stats for this user too when logged in. */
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
  /** Show the logged-in user's personal visit count on this site (default: true). */
  showUserPersonalStats?: boolean;
  /** Show monthly / yearly / total rows in addition to today / yesterday / weekly (default: false). */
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
}

/**
 * Simple, public-safe Website Visit Statistics widget (Image 2 style).
 * Can be placed beside the site (`placement="sidebar"`) or below the site (`placement="footer"`).
 * Shows per-site visit summary and logged-in user stats without exposing sensitive visitor IPs/User-Agents.
 */
export const SiteVisitStatsWidget: React.FC<SiteVisitStatsWidgetProps> = ({
  siteName,
  userId,
  userName,
  isAdmin = false,
  onOpenAdminAnalytics,
  placement = 'sidebar',
  contentStats,
  showUserPersonalStats = true,
  showExtendedPeriods = false,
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

  const [summaryData, setSummaryData] = useState<SiteVisitsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await requestIpApi<SiteVisitsSummaryResponse>(
        { apiBaseUrl, token, headers, fetcher },
        '/SiteVisits/GetSummary',
        {
          query: {
            softwareCode: siteName || 'ALL',
            languageCode: lang,
            userId: userId || undefined,
          },
        }
      );
      setSummaryData(res);
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load site statistics');
      setErrorMsg(e.message);
      onError?.(e);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, lang, siteName, userId]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (!refreshIntervalMs || refreshIntervalMs < 5000) return;
    const timer = setInterval(loadSummary, refreshIntervalMs);
    return () => clearInterval(timer);
  }, [refreshIntervalMs, loadSummary]);

  const formatStatVal = (val: number | string | null | undefined) => {
    if (typeof val === 'string' && Number.isNaN(Number(val))) return val;
    const grouped = formatGroupedCount(val ?? 0);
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
    ...(showUserPersonalStats && userId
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
          {
            key: 'total_visits',
            label: mt('sb_visits_metric_total', 'کل بازدیدها', 'Total Visits'),
            value: s?.totalVisits ?? 0,
          },
        ]
      : []),
  ];

  const renderSection = (
    sectionTitle: string,
    icon: React.ReactNode,
    rows: StatRowItem[]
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
          sx={{
            justifyContent: 'space-between',
            alignItems: 'center',
            py: 0.85,
            px: 1.75,
            borderBottom:
              idx === rows.length - 1
                ? 'none'
                : `1px dashed ${theme.palette.divider}`,
          }}
        >
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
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
            sx={{
              fontWeight: 800,
              color: row.highlightColor || 'text.primary',
              fontSize: '0.86rem',
              flexShrink: 0,
            }}
          >
            {formatStatVal(row.value)}
          </Typography>
        </Stack>
      ))}
    </Box>
  );

  const isFooter = placement === 'footer';
  const hasContentStats = Boolean(contentStats?.items && contentStats.items.length > 0);
  const displayUser = (userName || userId || '').trim();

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
      {/* Classic Blue + Golden Badge Header (Image 2) */}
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
            <Typography
              variant="caption"
              noWrap
              sx={{ opacity: 0.85, display: 'block', fontSize: '0.72rem' }}
            >
              {s?.softwareName || siteName}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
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
              onClick={loadSummary}
              disabled={loading}
              sx={{ color: '#fff' }}
            >
              <RefreshRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      {loading && <LinearProgress sx={{ height: 2 }} />}
      {errorMsg && (
        <Alert severity="warning" sx={{ borderRadius: 0, py: 0.5 }}>
          {errorMsg}
        </Alert>
      )}

      {/* Body: Sidebar stacked vs Footer responsive multi-column */}
      <Box
        sx={
          isFooter
            ? {
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  md: hasContentStats ? 'repeat(3, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))',
                },
                '& > *': {
                  borderBottom: { xs: `1px solid ${theme.palette.divider}`, md: 'none' },
                  borderInlineEnd: { md: `1px solid ${theme.palette.divider}` },
                },
                '& > *:last-child': {
                  borderBottom: 'none',
                  borderInlineEnd: 'none',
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
