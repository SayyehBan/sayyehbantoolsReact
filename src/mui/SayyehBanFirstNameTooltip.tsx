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
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import WcOutlinedIcon from '@mui/icons-material/WcOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import { cleanString } from '../converters/stringExtensions';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { formatGroupedCount, useMuiTranslator } from './muiI18n';

export interface FirstNameOriginItem {
  nameOriginId: number;
  originName: string;
}

export interface FirstNameGenderItem {
  genderTitleId: number;
  genderTitle: string;
  sexTitle?: string;
  maritalTitle?: string;
}

export interface FirstNameTooltipData {
  firstNameId: number;
  firstName: string;
  counts?: number;
  isApproved?: boolean;
  meaningText?: string | null;
  origins?: FirstNameOriginItem[];
  genders?: FirstNameGenderItem[];
}

export interface SayyehBanFirstNameTooltipProps {
  firstNameId?: number | null;
  nameText?: string | null;
  tooltipData?: FirstNameTooltipData | null;
  apiBaseUrl?: string;
  gatewayUrl?: string;
  civilRegistryPrefix?: string;
  languageCode?: string;
  children?: React.ReactNode;
}

const firstNameCache = new Map<string, FirstNameTooltipData | null>();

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
 * Reusable MUI Hover Tooltip for First Names.
 * Displays 1:N origins, associated genders, meaning, and usage count in the active language.
 */
export const SayyehBanFirstNameTooltip: React.FC<SayyehBanFirstNameTooltipProps> = ({
  firstNameId,
  nameText,
  tooltipData,
  apiBaseUrl,
  gatewayUrl,
  civilRegistryPrefix = 'civil-registry',
  languageCode,
  children,
}) => {
  const { lang, isRtl, mt } = useMuiTranslator(languageCode, 'rtl');
  const [data, setData] = useState<FirstNameTooltipData | null>(tooltipData ?? null);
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
    if (!baseUrl || (!firstNameId && !cleanName)) return;

    const cacheKey = `${normLang}:${firstNameId ?? ''}:${cleanName}`;
    if (firstNameCache.has(cacheKey)) {
      setData(firstNameCache.get(cacheKey) ?? null);
      return;
    }

    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    try {
      const params = new URLSearchParams({ languageCode: normLang });
      if (firstNameId && firstNameId > 0) params.set('firstNameId', String(firstNameId));
      if (cleanName) params.set('nameText', cleanName);

      const resp = await fetch(`${baseUrl}/api/v1/FirstNames/Tooltip?${params.toString()}`);
      if (resp.ok) {
        const json = (await resp.json()) as FirstNameTooltipData;
        firstNameCache.set(cacheKey, json);
        setData(json);
      } else {
        firstNameCache.set(cacheKey, null);
      }
    } catch {
      // ignore hover fetch errors gracefully
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [tooltipData, baseUrl, firstNameId, cleanName, normLang]);

  const activeData = tooltipData ?? data;

  const content = (
    <Box
      dir={isRtl ? 'rtl' : 'ltr'}
      sx={{ p: 0.75, minWidth: 220, maxWidth: 340 }}
    >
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
              <BadgeOutlinedIcon fontSize="small" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {activeData.firstName || cleanName}
              </Typography>
            </Stack>
            {typeof activeData.counts === 'number' && (
              <Chip
                size="small"
                color="primary"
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
                {mt('name_tooltip_origins', 'ریشه نام', 'Name Origins')}:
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

          <Box>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mb: 0.5 }}>
              <WcOutlinedIcon sx={{ fontSize: 15 }} />
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                {mt('name_tooltip_genders', 'جنسیت‌های مرتبط', 'Associated Genders')}:
              </Typography>
            </Stack>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
              {activeData.genders && activeData.genders.length > 0 ? (
                activeData.genders.map((g) => (
                  <Chip
                    key={g.genderTitleId}
                    size="small"
                    label={[g.genderTitle, g.sexTitle, g.maritalTitle].filter(Boolean).join(' / ')}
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
            border: '1px solid rgba(56, 189, 248, 0.35)',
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
          borderColor: 'primary.main',
        }}
      >
        {children ?? cleanName}
      </Box>
    </Tooltip>
  );
};
