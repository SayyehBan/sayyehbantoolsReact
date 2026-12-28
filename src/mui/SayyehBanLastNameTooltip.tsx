import React, { useCallback, useRef, useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import FamilyRestroomOutlinedIcon from '@mui/icons-material/FamilyRestroomOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import { cleanString } from '../converters/stringExtensions';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { formatGroupedCount, useMuiTranslator } from './muiI18n';
import type { FirstNameOriginItem } from './SayyehBanFirstNameTooltip';

export interface LastNameTooltipData {
  lastNameId: number;
  lastName: string;
  counts?: number;
  isApproved?: boolean;
  meaningText?: string | null;
  origins?: FirstNameOriginItem[];
}

export interface SayyehBanLastNameTooltipProps {
  lastNameId?: number | null;
  nameText?: string | null;
  tooltipData?: LastNameTooltipData | null;
  apiBaseUrl?: string;
  gatewayUrl?: string;
  civilRegistryPrefix?: string;
  languageCode?: string;
  children?: React.ReactNode;
}

const lastNameCache = new Map<string, LastNameTooltipData | null>();

function resolveBaseUrl(apiBaseUrl?: string, gatewayUrl?: string, prefix = 'civil-registry'): string {
  if (apiBaseUrl && apiBaseUrl.trim()) return apiBaseUrl.replace(/\/+$/, '');
  if (gatewayUrl && gatewayUrl.trim()) {
    const gw = gatewayUrl.replace(/\/+$/, '');
    const p = prefix.replace(/^\/+|\/+$/g, '');
    return p ? `${gw}/${p}` : gw;
  }
  return '';
}

/**
 * Reusable MUI Hover Tooltip for Last Names.
 * Displays 1:N origins, meaning, and usage count in the active language.
 */
export const SayyehBanLastNameTooltip: React.FC<SayyehBanLastNameTooltipProps> = ({
  lastNameId,
  nameText,
  tooltipData,
  apiBaseUrl,
  gatewayUrl,
  civilRegistryPrefix = 'civil-registry',
  languageCode,
  children,
}) => {
  const { lang, isRtl, mt } = useMuiTranslator(languageCode, 'rtl');
  const [data, setData] = useState<LastNameTooltipData | null>(tooltipData ?? null);
  const [loading, setLoading] = useState(false);
  const fetchingRef = useRef(false);

  const normLang = normalizeLanguageCode(lang, 'fa');
  const cleanName = nameText ? cleanString(nameText, normLang) : '';
  const baseUrl = resolveBaseUrl(apiBaseUrl, gatewayUrl, civilRegistryPrefix);

  const handleOpen = useCallback(async () => {
    if (tooltipData) {
      setData(tooltipData);
      return;
    }
    if (!baseUrl || (!lastNameId && !cleanName)) return;

    const cacheKey = `${normLang}:${lastNameId ?? ''}:${cleanName}`;
    if (lastNameCache.has(cacheKey)) {
      setData(lastNameCache.get(cacheKey) ?? null);
      return;
    }

    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    try {
      const params = new URLSearchParams({ languageCode: normLang });
      if (lastNameId && lastNameId > 0) params.set('lastNameId', String(lastNameId));
      if (cleanName) params.set('nameText', cleanName);

      const resp = await fetch(`${baseUrl}/api/v1/LastNames/Tooltip?${params.toString()}`);
      if (resp.ok) {
        const json = (await resp.json()) as LastNameTooltipData;
        lastNameCache.set(cacheKey, json);
        setData(json);
      } else {
        lastNameCache.set(cacheKey, null);
      }
    } catch {
      // ignore hover fetch errors gracefully
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [tooltipData, baseUrl, lastNameId, cleanName, normLang]);

  const activeData = tooltipData ?? data;

  const content = (
    <Box dir={isRtl ? 'rtl' : 'ltr'} sx={{ p: 0.75, minWidth: 210, maxWidth: 330 }}>
      {loading ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <CircularProgress size={16} color="inherit" />
          <Typography variant="caption">
            {mt('name_tooltip_loading', 'در حال دریافت اطلاعات نام...', 'Loading name details...')}
          </Typography>
        </Stack>
      ) : !activeData ? (
        <Typography variant="caption">
          {mt('name_tooltip_no_info', 'اطلاعاتی ثبت نشده است', 'No details recorded')}
        </Typography>
      ) : (
        <Stack spacing={1}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <FamilyRestroomOutlinedIcon fontSize="small" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {activeData.lastName || cleanName}
              </Typography>
            </Stack>
            {typeof activeData.counts === 'number' && (
              <Chip
                size="small"
                color="secondary"
                variant="outlined"
                label={`${mt('name_tooltip_usage_count', 'تعداد استفاده', 'Usage Count')}: ${formatGroupedCount(activeData.counts)}`}
                sx={{ height: 20, fontSize: '0.7rem', color: 'inherit', borderColor: 'currentColor' }}
              />
            )}
          </Stack>

          <Divider sx={{ borderColor: 'rgba(255,255,255,0.18)' }} />

          <Box>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mb: 0.5 }}>
              <AccountTreeOutlinedIcon sx={{ fontSize: 15 }} />
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                {mt('lastname_tooltip_origins', 'ریشه نام خانوادگی', 'Last Name Origins')}:
              </Typography>
            </Stack>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
              {activeData.origins && activeData.origins.length > 0 ? (
                activeData.origins.map((o) => (
                  <Chip
                    key={o.nameOriginId}
                    size="small"
                    label={o.originName}
                    sx={{ height: 20, fontSize: '0.7rem', bgcolor: 'rgba(255,255,255,0.16)', color: 'inherit' }}
                  />
                ))
              ) : (
                <Typography variant="caption" sx={{ opacity: 0.75 }}>—</Typography>
              )}
            </Stack>
          </Box>

          {activeData.meaningText && (
            <Box>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mb: 0.25 }}>
                <MenuBookOutlinedIcon sx={{ fontSize: 15 }} />
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  {mt('name_tooltip_meaning', 'معنی', 'Meaning')}:
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ display: 'block', lineHeight: 1.5, opacity: 0.92 }}>
                {activeData.meaningText}
              </Typography>
            </Box>
          )}
        </Stack>
      )}
    </Box>
  );

  return (
    <Tooltip
      title={content}
      arrow
      enterDelay={200}
      onOpen={handleOpen}
      slotProps={{
        tooltip: {
          sx: {
            bgcolor: 'rgba(15, 23, 42, 0.95)',
            color: '#f8fafc',
            border: '1px solid rgba(168, 85, 247, 0.35)',
            backdropFilter: 'blur(10px)',
            boxShadow: 6,
            borderRadius: 2,
          },
        },
      }}
    >
      <Box
        component="span"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          cursor: 'help',
          borderBottom: '1px dashed',
          borderColor: 'secondary.main',
        }}
      >
        {children ?? cleanName}
      </Box>
    </Tooltip>
  );
};
