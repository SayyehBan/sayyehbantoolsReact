import React, { useEffect, useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { IpServiceApiConfig, renderCountryFlagBadge } from './ipApiClient';
import { IPAccessCheckResult } from './CountryIpSanctionsManager';
import { useMuiTranslator } from './muiI18n';

export interface IPAccessGuardProps extends IpServiceApiConfig {
  children: React.ReactNode;
  /** IP address to verify (if omitted, uses CheckIPAccess with `ip` query or skips if empty). */
  ip?: string;
  /** Language code ('fa' | 'en'). */
  languageCode?: string;
  /** Custom fallback component when access is denied (403). */
  fallback?: (result: IPAccessCheckResult) => React.ReactNode;
}

/**
 * Optional guard component that verifies IP/Country access against API_IP_Addresses.
 * When a country or IP is sanctioned/blocked, prevents rendering protected children.
 */
export const IPAccessGuard: React.FC<IPAccessGuardProps> = ({
  children,
  ip,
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
    if (!ip) {
      setBlockedResult(null);
      return;
    }
    let cancelled = false;
    const fetchFn = fetcher || fetch;
    const cleanBase = (apiBaseUrl || '/ip/api/v1').replace(/\/+$/, '');
    const hdrs: Record<string, string> = { Accept: 'application/json', ...(headers || {}) };
    if (token) hdrs.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;

    fetchFn(`${cleanBase}/IPRestrictions/CheckIPAccess?ip=${encodeURIComponent(ip)}`, {
      headers: hdrs,
    })
      .then(async (res) => {
        const data = (await res.json()) as IPAccessCheckResult;
        if (cancelled) return;
        if (!res.ok || !data.isAllowed || !data.isActive || !data.isVisible) {
          setBlockedResult(data);
        } else {
          setBlockedResult(null);
        }
      })
      .catch(() => {
        if (!cancelled) setBlockedResult(null);
      });

    return () => {
      cancelled = true;
    };
  }, [ip, apiBaseUrl, token, checkTick]);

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
