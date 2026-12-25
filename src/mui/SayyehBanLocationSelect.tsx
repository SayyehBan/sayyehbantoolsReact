import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Chip, Stack, SxProps, Theme, Typography } from '@mui/material';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { useMuiTranslator } from './muiI18n';
import { SayyehBanDropdownBase } from './SayyehBanDropdownBase';

export interface GeoLocationOption {
  locationId: number;
  categoryId?: number;
  categoryTitle?: string | null;
  level?: number;
  newName: string;
  oldName?: string | null;
  fullLocationPath?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  zoomLevel?: number | null;
  placeUsageType?: string | null;
}

export interface SayyehBanLocationSelectProps {
  variant?: 'pill' | 'field';
  value?: number | '' | null;
  onChange: (locationId: number | '', location: GeoLocationOption | null) => void;
  locations?: readonly GeoLocationOption[];
  apiBaseUrl?: string;
  gatewayUrl?: string;
  geoMapPrefix?: string;
  fallbackApiBaseUrl?: string;
  languageCode?: string;
  take?: number;
  searchable?: boolean;
  compact?: boolean;
  allowEmpty?: boolean;
  emptyLabel?: string;
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  loading?: boolean;
  enableRealtime?: boolean;
  sx?: SxProps<Theme>;
}

function resolveGeoMapBaseUrl(
  apiBaseUrl?: string,
  gatewayUrl?: string,
  geoMapPrefix = 'geo-map'
): string {
  if (apiBaseUrl && apiBaseUrl.trim()) {
    return apiBaseUrl.replace(/\/+$/, '');
  }
  if (gatewayUrl && gatewayUrl.trim()) {
    const cleanGw = gatewayUrl.replace(/\/+$/, '');
    const cleanPrefix = geoMapPrefix.replace(/^\/+|\/+$/g, '');
    return cleanPrefix ? `${cleanGw}/${cleanPrefix}` : cleanGw;
  }
  return '';
}

/**
 * Reusable searchable Location / Path dropdown selector backed by API_GeoMap.
 * Displays full hierarchy path (Planet -> Continent -> Country -> ... -> Alley),
 * Old/New name, Category badge, and supports remote search in 99 languages.
 */
export const SayyehBanLocationSelect: React.FC<SayyehBanLocationSelectProps> = ({
  variant = 'field',
  value = '',
  onChange,
  locations,
  apiBaseUrl,
  gatewayUrl,
  geoMapPrefix = 'geo-map',
  fallbackApiBaseUrl,
  languageCode,
  take = 30,
  searchable = true,
  compact = false,
  allowEmpty = true,
  emptyLabel,
  label,
  placeholder,
  searchPlaceholder,
  size = 'small',
  fullWidth = true,
  disabled = false,
  required = false,
  error = false,
  helperText,
  loading: externalLoading = false,
  enableRealtime = true,
  sx,
}) => {
  const { i18n } = useTranslation();
  const activeLang = normalizeLanguageCode(languageCode || i18n.language || 'fa');
  const { mt } = useMuiTranslator(activeLang, 'rtl');
  const [fetched, setFetched] = useState<GeoLocationOption[]>([]);
  const [fetching, setFetching] = useState(false);
  const lastQueryRef = useRef('');

  const resolvedApiBase = useMemo(
    () => resolveGeoMapBaseUrl(apiBaseUrl, gatewayUrl, geoMapPrefix),
    [apiBaseUrl, gatewayUrl, geoMapPrefix]
  );
  const cleanFallbackBase = useMemo(
    () => (fallbackApiBaseUrl ? fallbackApiBaseUrl.replace(/\/+$/, '') : ''),
    [fallbackApiBaseUrl]
  );
  const activeHubBaseRef = useRef<string>(resolvedApiBase);

  const fetchLocations = useCallback(
    async (query = ''): Promise<GeoLocationOption[]> => {
      lastQueryRef.current = query;
      const candidates = [resolvedApiBase, cleanFallbackBase].filter(Boolean);
      if (candidates.length === 0) return [];
      const params = new URLSearchParams({
        languageCode: activeLang,
        take: String(take),
      });
      if (query.trim()) {
        params.set('searchText', query.trim());
      }
      for (const base of candidates) {
        try {
          const resp = await fetch(`${base}/api/v1/Locations/Search?${params.toString()}`);
          if (resp.ok) {
            activeHubBaseRef.current = base;
            const data = await resp.json();
            return Array.isArray(data) ? data : [];
          }
        } catch {
          // try next candidate base URL
        }
      }
      return [];
    },
    [resolvedApiBase, cleanFallbackBase, activeLang, take]
  );

  useEffect(() => {
    if (locations && locations.length > 0) return;
    if (!resolvedApiBase) return;

    let cancelled = false;
    setFetching(true);
    fetchLocations('')
      .then((data) => {
        if (!cancelled) setFetched(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [locations, resolvedApiBase, fetchLocations]);

  // Real-time SignalR subscription so dropdown refreshes without page reload when addresses change
  useEffect(() => {
    const hubBase = activeHubBaseRef.current || resolvedApiBase || cleanFallbackBase;
    if (!enableRealtime || (locations && locations.length > 0) || !hubBase) return;
    let disposed = false;
    let connection: { stop: () => Promise<void> } | null = null;

    // @ts-ignore - @microsoft/signalr is an optional peerDependency provided by host apps
    import('@microsoft/signalr')
      .then(({ HubConnectionBuilder, LogLevel }: any) => {
        if (disposed) return;
        const conn = new HubConnectionBuilder()
          .withUrl(`${hubBase}/hubs/geomap`)
          .withAutomaticReconnect()
          .configureLogging(LogLevel.None)
          .build();

        const refresh = () => {
          fetchLocations(lastQueryRef.current)
            .then((data) => {
              if (!disposed) setFetched(data);
            })
            .catch(() => {});
        };

        conn.on('LocationChanged', refresh);
        conn.on('CategoryChanged', refresh);
        conn.start().catch(() => {
          if (!disposed && cleanFallbackBase && hubBase !== cleanFallbackBase) {
            const fbConn = new HubConnectionBuilder()
              .withUrl(`${cleanFallbackBase}/hubs/geomap`)
              .withAutomaticReconnect()
              .configureLogging(LogLevel.None)
              .build();
            fbConn.on('LocationChanged', refresh);
            fbConn.on('CategoryChanged', refresh);
            fbConn.start().catch(() => {});
            connection = fbConn;
          }
        });
        connection = conn;
      })
      .catch(() => {});

    return () => {
      disposed = true;
      if (connection) {
        connection.stop().catch(() => {});
      }
    };
  }, [enableRealtime, locations, resolvedApiBase, cleanFallbackBase, fetchLocations]);

  const items = useMemo<readonly GeoLocationOption[]>(() => {
    if (locations && locations.length > 0) return locations;
    return fetched;
  }, [locations, fetched]);

  const resolvedLabel = label ?? mt('geomap_select_location_label', 'انتخاب مکان / مسیر', 'Select Location / Path');
  const resolvedPlaceholder =
    placeholder ?? mt('geomap_select_location_placeholder', 'جستجو و انتخاب شهر یا مکان...', 'Search & select city or location...');
  const resolvedSearchPlaceholder =
    searchPlaceholder ?? mt('geomap_select_location_search', 'جستجوی نام جدید، نام قدیم یا مسیر...', 'Search new name, old name, or path...');
  const resolvedEmptyLabel = emptyLabel ?? mt('common_none', 'بدون انتخاب', 'None');

  return (
    <SayyehBanDropdownBase<GeoLocationOption>
      variant={variant}
      value={value ?? ''}
      options={items}
      getOptionValue={(loc) => loc.locationId}
      getOptionLabel={(loc) => loc.fullLocationPath || loc.newName}
      getOptionSearchText={(loc) =>
        [loc.newName, loc.oldName, loc.fullLocationPath, loc.categoryTitle]
          .filter(Boolean)
          .join(' ')
      }
      onChange={(val, loc) => {
        if (val === '' || val === null || val === undefined) {
          onChange('', null);
          return;
        }
        onChange(Number(val), loc ?? null);
      }}
      onRemoteSearch={locations && locations.length > 0 ? undefined : fetchLocations}
      searchable={searchable}
      compact={compact}
      allowEmpty={allowEmpty}
      emptyLabel={resolvedEmptyLabel}
      label={resolvedLabel}
      placeholder={resolvedPlaceholder}
      searchPlaceholder={resolvedSearchPlaceholder}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
      required={required}
      error={error}
      helperText={helperText}
      loading={externalLoading || fetching}
      languageCode={activeLang}
      sx={sx}
      renderOptionRow={(loc) => (
        <Stack direction="row" spacing={1} sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1} sx={{ minWidth: 0, flex: 1, alignItems: 'center' }}>
            <LocationOnOutlinedIcon fontSize="small" color="primary" />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                {loc.newName}
                {loc.oldName ? (
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ mx: 0.75 }}>
                    ({mt('geomap_old_name_prefix', 'قدیم:', 'Old:')} {loc.oldName})
                  </Typography>
                ) : null}
              </Typography>
              {loc.fullLocationPath ? (
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                  {loc.fullLocationPath}
                </Typography>
              ) : null}
            </Box>
          </Stack>
          {loc.categoryTitle ? (
            <Chip label={loc.categoryTitle} size="small" variant="outlined" sx={{ fontSize: '0.7rem', height: 20 }} />
          ) : null}
        </Stack>
      )}
    />
  );
};
