import React, { useEffect, useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { IpServiceApiConfig, renderCountryFlagBadge } from './ipApiClient';
import { IPAccessCheckResult } from './CountryIpSanctionsManager';
import { useMuiTranslator } from './muiI18n';

export interface IPAccessGuardProps extends IpServiceApiConfig {
  children: React.ReactNode;
  /** IP address to verify; when omitted, detects visitor public IP automatically. */
  ip?: string;
  /** Website / service code used for automatic entry visit logging (e.g. "react-api-language"). */
  siteName?: string;
  /** Optional logged-in user identifier sent with visit tracking. */
  userId?: string | null;
  /** Automatically logs visitor arrival to /SiteVisits/Track once per session. Defaults to true when siteName is set. */
  autoTrackVisit?: boolean;
  /** Language code ('fa' | 'en'). */
  languageCode?: string;
  /** Custom fallback component when access is denied (403). */
  fallback?: (result: IPAccessCheckResult) => React.ReactNode;
}

interface DetectedVisitorGeo {
  ip: string;
  countryCode?: string | null;
  country?: string | null;
  city?: string | null;
}

async function detectPublicVisitor(fetcher: typeof fetch): Promise<DetectedVisitorGeo | null> {
  const withTimeout = async (url: string, ms = 3500) => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), ms) : null;
    try {
      const res = await fetcher(url, { signal: controller?.signal });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const ipWho = await withTimeout('https://ipwho.is/');
  if (ipWho && ipWho.success !== false && typeof ipWho.ip === 'string' && ipWho.ip.trim()) {
    return {
      ip: ipWho.ip.trim(),
      countryCode: ipWho.country_code || null,
      country: ipWho.country || null,
      city: ipWho.city || null,
    };
  }

  const ipify = await withTimeout('https://api64.ipify.org?format=json');
  if (ipify && typeof ipify.ip === 'string' && ipify.ip.trim()) {
    return { ip: ipify.ip.trim() };
  }

  return null;
}

/**
 * Optional guard component that verifies IP/Country access against API_IP_Addresses
 * and automatically records visitor entry once per browser session.
 * When a country or IP is sanctioned/blocked, prevents rendering protected children.
 */
export const IPAccessGuard: React.FC<IPAccessGuardProps> = ({
  children,
  ip,
  siteName,
  userId,
  autoTrackVisit = true,
  apiBaseUrl = '/ip/api/v1',
  token,
  headers,
  fetcher,
  languageCode,
  fallback,
}) => {
  const { mt } = useMuiTranslator(languageCode);
  const [blockedResult, setBlockedResult] = useState<IPAccessCheckResult | null>(null);
  const [checkTick, setCheckTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fetchFn = fetcher || fetch;
    const cleanBase = (apiBaseUrl || '/ip/api/v1').replace(/\/+$/, '');
    const hdrs: Record<string, string> = { Accept: 'application/json', ...(headers || {}) };
    if (token) hdrs.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;

    const run = async () => {
      let resolvedIp = (ip || '').trim();
      let geo: DetectedVisitorGeo | null = resolvedIp ? { ip: resolvedIp } : null;

      if (!resolvedIp) {
        geo = await detectPublicVisitor(fetchFn);
        resolvedIp = geo?.ip || '';
      }

      if (cancelled) return;

      let allowed = true;
      if (resolvedIp) {
        try {
          const checkUrl = new URL(
            `${cleanBase}/IPRestrictions/CheckIPAccess`,
            typeof window !== 'undefined' ? window.location.origin : 'http://localhost'
          );
          checkUrl.searchParams.set('ip', resolvedIp);
          if (geo?.countryCode) {
            checkUrl.searchParams.set('countryCode', geo.countryCode);
          }
          const res = await fetchFn(checkUrl.toString(), { headers: hdrs });
          const data = (await res.json().catch(() => null)) as IPAccessCheckResult | null;
          if (cancelled) return;
          const explicitlyBlocked =
            res.status === 403 ||
            (res.ok &&
              data !== null &&
              typeof data.isAllowed === 'boolean' &&
              (!data.isAllowed || !data.isActive || !data.isVisible));
          if (explicitlyBlocked && data) {
            allowed = false;
            setBlockedResult(data);
          } else {
            setBlockedResult(null);
          }
        } catch {
          if (!cancelled) setBlockedResult(null);
        }
      } else {
        setBlockedResult(null);
      }

      if (!cancelled && allowed && autoTrackVisit && siteName && typeof window !== 'undefined') {
        const trackKey = `sb_visit_tracked_${siteName}`;
        const alreadyTracked = window.sessionStorage?.getItem(trackKey);
        if (!alreadyTracked) {
          window.sessionStorage?.setItem(trackKey, resolvedIp || '1');
          const trackHeaders: Record<string, string> = {
            ...hdrs,
            'Content-Type': 'application/json',
          };
          fetchFn(`${cleanBase}/SiteVisits/Track`, {
            method: 'POST',
            headers: trackHeaders,
            body: JSON.stringify({
              softwareCode: siteName,
              userID: userId || undefined,
              publicIP: resolvedIp || undefined,
              countryCode: geo?.countryCode || undefined,
              country: geo?.country || undefined,
              city: geo?.city || undefined,
              clientPlatform: 'Web',
              clientLanguage: typeof navigator !== 'undefined' ? navigator.language : languageCode || 'fa',
              clientTimezone:
                typeof Intl !== 'undefined'
                  ? Intl.DateTimeFormat().resolvedOptions().timeZone
                  : undefined,
              userAgentString: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
              referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
            }),
          }).catch(() => {
            window.sessionStorage?.removeItem(trackKey);
          });
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [ip, siteName, autoTrackVisit, apiBaseUrl, token, checkTick]);

  if (blockedResult) {
    if (fallback) return <>{fallback(blockedResult)}</>;
    return (
      <Box
        sx={{
          minHeight: '60vh',
          display: 'grid',
          placeItems: 'center',
          p: 3,
        }}
      >
        <Paper
          variant="outlined"
          sx={{
            p: 4,
            maxWidth: 480,
            textAlign: 'center',
            borderRadius: 4,
          }}
        >
          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <BlockRoundedIcon color="error" sx={{ fontSize: 52 }} />
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              {renderCountryFlagBadge(blockedResult.countryCode, blockedResult.countryCode, 'md')}
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {mt('sb_guard_denied_title', 'دسترسی مسدود شده است (403)', 'Access Denied (403)')}
              </Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {blockedResult.reason ||
                mt(
                  'sb_guard_denied_desc',
                  'دسترسی این آدرس IP یا کشور به این سامانه مسدود شده است.',
                  'Access from this IP address or country is restricted.'
                )}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => setCheckTick((t) => t + 1)}
            >
              {mt('sb_guard_retry', 'بررسی مجدد', 'Retry')}
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  return <>{children}</>;
};

export default IPAccessGuard;
