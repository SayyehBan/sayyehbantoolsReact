import React, { useCallback, useMemo } from 'react';
import { Chip, Stack, SxProps, Theme, Typography } from '@mui/material';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import { formatDate } from '../dateTime/localeDateTime';
import { formatGroupedCount, useMuiTranslator } from './muiI18n';
import {
  MultiColumnRemoteResponse,
  SayyehBanMultiColumnSelect,
} from './SayyehBanMultiColumnSelect';

export type CitizenAccessLevel =
  | 'public'
  | 'standard'
  | 'restricted'
  | 'confidential'
  | 'full';

export interface CitizenQuickItem {
  globalCitizenId: string;
  nationalIdOrPassport?: string | null;
  nationalIdOrPassportNew?: string | null;
  identityNumber?: string | null;
  serial?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fatherName?: string | null;
  motherName?: string | null;
  genderTitle?: string | null;
  birthDate?: string | null;
  countryName?: string | null;
  nationalityName?: string | null;
  isApproved?: boolean;
  isDeceased?: boolean;
  isConfidential?: boolean;
  isSpy?: boolean;
  isForeignSpy?: boolean;
  isOnCovertMission?: boolean;
  /** Primary face FileTableStreamId returned by GlobalCitizen_QuickSearch. */
  primaryFaceStreamId?: string | null;
  /** Optional direct photo URL or base64 if provided by a custom endpoint. */
  photoUrl?: string | null;
  faceImageUrl?: string | null;
  avatarBase64?: string | null;
  [key: string]: any;
}

export interface SayyehBanCitizenSelectProps {
  /** Base URL of Civil Registry API (or Gateway URL when routed via gateway). */
  apiBaseUrl?: string;
  /** Relative QuickSearch endpoint (default: 'api/v1/Citizens/QuickSearch'). */
  endpoint?: string;
  /** Optional custom photo URL builder for a citizen item. */
  photoUrlBuilder?: (citizen: CitizenQuickItem) => string | null | undefined;
  /** Optional custom fetcher override. */
  onFetchCitizens?: (
    query: string,
    take: number,
    signal?: AbortSignal
  ) => Promise<MultiColumnRemoteResponse<CitizenQuickItem> | readonly CitizenQuickItem[]>;
  value?: string | null;
  onChange: (citizenId: string, citizen: CitizenQuickItem | null) => void;
  languageCode?: string;
  /** Role/access level controlling confidential records, spy flags, national IDs & photos. */
  accessLevel?: CitizenAccessLevel;
  /** Explicit override: allow viewing confidential citizen records. */
  canViewConfidential?: boolean;
  /** Explicit override: allow viewing spy / covert status badges. */
  canViewSpyStatus?: boolean;
  /** Explicit override: allow viewing full National ID / Passport (masks digits when false). */
  canViewNationalId?: boolean;
  /** Explicit override: allow viewing citizen photo avatar (default: true). */
  canViewPhoto?: boolean;
  label?: string;
  placeholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  disabled?: boolean;
  required?: boolean;
  allowEmpty?: boolean;
  error?: boolean;
  helperText?: string;
  take?: number;
  showSearchMeta?: boolean;
  menuMinWidth?: number;
  sx?: SxProps<Theme>;
}

function maskIdentifier(raw: string): string {
  const s = raw.trim();
  if (s.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
}

function normalizeQuickPayload(data: any): MultiColumnRemoteResponse<CitizenQuickItem> {
  if (Array.isArray(data)) {
    return {
      items: data,
      meta: { source: 'sql', cachedCount: data.length, totalMatched: data.length, tookMs: 0 },
    };
  }
  if (data && Array.isArray(data.items)) {
    return {
      items: data.items,
      meta: {
        source: data.source || 'sql',
        cachedCount: data.cachedCount ?? data.items.length,
        totalMatched: data.totalMatched ?? data.totalCount ?? data.items.length,
        tookMs: data.tookMs ?? 0,
      },
    };
  }
  return { items: [], meta: { source: 'sql', cachedCount: 0, totalMatched: 0, tookMs: 0 } };
}

/**
 * Shared multi-column Citizen selector component (matching SayyehBan Civil Registry dropdown + citizen photo + access control).
 * Designed to be reused across all SayyehBan React frontends wherever a citizen must be selected.
 */
export const SayyehBanCitizenSelect: React.FC<SayyehBanCitizenSelectProps> = ({
  apiBaseUrl = 'http://localhost:5090',
  endpoint = 'api/v1/Citizens/QuickSearch',
  photoUrlBuilder,
  onFetchCitizens,
  value = '',
  onChange,
  languageCode,
  accessLevel = 'standard',
  canViewConfidential,
  canViewSpyStatus,
  canViewNationalId,
  canViewPhoto = true,
  label,
  placeholder,
  size = 'small',
  fullWidth = true,
  disabled = false,
  required = false,
  allowEmpty = true,
  error = false,
  helperText,
  take = 25,
  showSearchMeta = true,
  menuMinWidth = 440,
  sx,
}) => {
  const { lang, mt } = useMuiTranslator(languageCode, 'rtl');

  const allowConfidential =
    canViewConfidential ??
    (accessLevel === 'confidential' || accessLevel === 'full');
  const allowSpy =
    canViewSpyStatus ??
    (accessLevel === 'restricted' || accessLevel === 'confidential' || accessLevel === 'full');
  const allowFullNationalId =
    canViewNationalId ?? accessLevel !== 'public';

  const cleanBase = apiBaseUrl.replace(/\/+$/, '');
  const cleanEndpoint = endpoint.replace(/^\/+/, '');

  const resolveCitizenPhoto = useCallback(
    (c: CitizenQuickItem): string | null | undefined => {
      if (!canViewPhoto) return null;
      if (c.isConfidential && !allowConfidential) return null;
      if (photoUrlBuilder) return photoUrlBuilder(c);
      if (c.photoUrl) return c.photoUrl;
      if (c.faceImageUrl) return c.faceImageUrl;
      if (c.avatarBase64) return c.avatarBase64;
      if (c.primaryFaceStreamId) {
        return `${cleanBase}/api/v1/Biometrics/Stream/${c.primaryFaceStreamId}`;
      }
      return null;
    },
    [canViewPhoto, allowConfidential, photoUrlBuilder, cleanBase]
  );

  const handleRemoteSearch = useCallback(
    async (query: string, limit: number, signal?: AbortSignal) => {
      if (onFetchCitizens) {
        return onFetchCitizens(query, limit, signal);
      }
      const params = new URLSearchParams({
        languageCode: lang,
        take: String(limit),
      });
      if (query) params.set('searchText', query);
      if (!allowConfidential) params.set('includeConfidential', 'false');

      const resp = await fetch(`${cleanBase}/${cleanEndpoint}?${params.toString()}`, {
        signal,
      });
      if (!resp.ok) {
        return { items: [], meta: { source: 'sql', cachedCount: 0, totalMatched: 0, tookMs: 0 } };
      }
      const json = await resp.json();
      return normalizeQuickPayload(json);
    },
    [onFetchCitizens, lang, allowConfidential, cleanBase, cleanEndpoint]
  );

  const filterCitizenByAccess = useCallback(
    (c: CitizenQuickItem): boolean => {
      if (c.isConfidential && !allowConfidential) return false;
      return true;
    },
    [allowConfidential]
  );

  const resolvedLabel =
    label ?? mt('sb_citizen_select_label', 'جستجو و انتخاب شهروند', 'Search & select citizen');
  const resolvedPlaceholder =
    placeholder ??
    mt(
      'sb_citizen_select_placeholder',
      'جستجو با کد ملی (۱۰/۲۰ رقمی)، نام، نام خانوادگی، GUID...',
      'Search by National ID, name, or GUID...'
    );

  const tooltipNode = useMemo(
    () => (
      <Stack spacing={0.4} sx={{ p: 0.25 }}>
        <Typography variant="caption" sx={{ fontWeight: 700 }}>
          {mt(
            'sb_citizen_3layer_title',
            'جستجوی هوشمند ۳ لایه (Redis ← Elasticsearch ← SQL)',
            '3-Layer Smart Search (Redis ← Elasticsearch ← SQL)'
          )}
        </Typography>
        <Typography variant="caption">
          {mt(
            'sb_citizen_3layer_desc',
            'نتایج بر اساس سطح دسترسی شما و همراه با تصویر چهره (در صورت وجود) نمایش داده می‌شوند.',
            'Results are filtered by your access level and show the citizen photo when available.'
          )}
        </Typography>
      </Stack>
    ),
    [mt]
  );

  return (
    <SayyehBanMultiColumnSelect<CitizenQuickItem>
      value={value}
      onChange={(val, opt) => onChange(val ? String(val) : '', opt)}
      getOptionValue={(c) => c.globalCitizenId}
      getOptionLabel={(c) => {
        const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim();
        const rawCode =
          c.nationalIdOrPassport && c.nationalIdOrPassport !== '-'
            ? c.nationalIdOrPassport
            : c.nationalIdOrPassportNew && c.nationalIdOrPassportNew !== '-'
              ? c.nationalIdOrPassportNew
              : '';
        const code = rawCode ? (allowFullNationalId ? rawCode : maskIdentifier(rawCode)) : '';
        return code ? `${fullName} (${code})` : fullName || c.globalCitizenId;
      }}
      getOptionSearchText={(c) =>
        [
          c.firstName,
          c.lastName,
          c.fatherName,
          allowFullNationalId ? c.nationalIdOrPassport : '',
          allowFullNationalId ? c.nationalIdOrPassportNew : '',
          c.identityNumber,
          c.countryName,
        ]
          .filter(Boolean)
          .join(' ')
      }
      getOptionImage={resolveCitizenPhoto}
      getImageFallbackText={(c) =>
        `${(c.firstName || '').trim().slice(0, 1)}${(c.lastName || '').trim().slice(0, 1)}`.trim() || '؟'
      }
      showImagePlaceholder={canViewPhoto}
      imageSize={44}
      imageShape="rounded"
      filterOption={filterCitizenByAccess}
      onRemoteSearch={handleRemoteSearch}
      take={take}
      label={resolvedLabel}
      placeholder={resolvedPlaceholder}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
      required={required}
      allowEmpty={allowEmpty}
      error={error}
      helperText={helperText}
      languageCode={lang}
      menuMinWidth={menuMinWidth}
      showSearchMeta={showSearchMeta}
      searchTooltipTitle={tooltipNode}
      sx={sx}
      renderRow={(citizen) => {
        const fullName = `${citizen.firstName || ''} ${citizen.lastName || ''}`.trim() || '—';
        const rawNid10 =
          citizen.nationalIdOrPassport && citizen.nationalIdOrPassport !== '-'
            ? citizen.nationalIdOrPassport
            : null;
        const rawNid20 =
          citizen.nationalIdOrPassportNew && citizen.nationalIdOrPassportNew !== '-'
            ? citizen.nationalIdOrPassportNew
            : null;
        const nid10 = rawNid10
          ? allowFullNationalId
            ? rawNid10
            : maskIdentifier(rawNid10)
          : null;
        const nid20 = rawNid20
          ? allowFullNationalId
            ? rawNid20
            : maskIdentifier(rawNid20)
          : null;

        return (
          <Stack spacing={0.45} sx={{ width: '100%', py: 0.15 }}>
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 0.5,
              }}
            >
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {fullName}
                </Typography>
                {citizen.fatherName && (
                  <Typography variant="caption" color="text.secondary">
                    ({mt('sb_citizen_father_name', 'نام پدر', 'Father')}: {citizen.fatherName})
                  </Typography>
                )}
                {citizen.genderTitle && (
                  <Chip
                    size="small"
                    label={citizen.genderTitle}
                    variant="outlined"
                    sx={{ height: 18, fontSize: '0.66rem' }}
                  />
                )}
              </Stack>

              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <Chip
                  size="small"
                  color={citizen.isApproved ? 'success' : 'default'}
                  label={
                    citizen.isApproved
                      ? mt('sb_citizen_approved', 'تأیید شده', 'Approved')
                      : mt('sb_citizen_pending', 'در انتظار تایید', 'Pending')
                  }
                  sx={{ height: 18, fontSize: '0.65rem' }}
                />
                {citizen.isDeceased && (
                  <Chip
                    size="small"
                    color="error"
                    variant="outlined"
                    label={mt('sb_citizen_deceased', 'فوت‌شده', 'Deceased')}
                    sx={{ height: 18, fontSize: '0.65rem' }}
                  />
                )}
                {citizen.isConfidential && <LockRoundedIcon sx={{ fontSize: 14 }} color="warning" />}
                {allowSpy && (citizen.isSpy || citizen.isForeignSpy) && (
                  <SecurityRoundedIcon
                    sx={{ fontSize: 14 }}
                    color={citizen.isForeignSpy ? 'error' : 'info'}
                  />
                )}
              </Stack>
            </Stack>

            <Stack
              direction="row"
              spacing={0.75}
              sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}
            >
              {nid10 && (
                <Chip
                  size="small"
                  variant="outlined"
                  color="primary"
                  label={`${mt('sb_citizen_national_id_10', 'کد ملی', 'ID')}: ${nid10}`}
                  sx={{ height: 19, fontSize: '0.68rem', fontFamily: 'monospace' }}
                />
              )}
              {nid20 && (
                <Chip
                  size="small"
                  variant="outlined"
                  label={`${mt('sb_citizen_national_id_20', '۲۰ رقمی', '20-digit')}: ${nid20}`}
                  sx={{ height: 19, fontSize: '0.68rem', fontFamily: 'monospace' }}
                />
              )}
              {citizen.identityNumber && citizen.identityNumber !== rawNid10 && allowFullNationalId && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontFamily: 'monospace', fontSize: '0.68rem' }}
                >
                  #{formatGroupedCount(citizen.identityNumber)}
                </Typography>
              )}
              {citizen.birthDate && (
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                  {formatDate(citizen.birthDate, lang)}
                </Typography>
              )}
              {citizen.countryName && (
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                  • {citizen.countryName}
                </Typography>
              )}
            </Stack>
          </Stack>
        );
      }}
    />
  );
};

export default SayyehBanCitizenSelect;
