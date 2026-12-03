import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Button,
  Divider,
  FormControlLabel,
  IconButton,
  Popover,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded';
import { THEME_PRESETS } from './theme';
import { useThemeContext } from './ThemeContext';
import { useMuiTranslator } from './muiI18n';

export interface GatewayQuickPreset {
  label: string;
  url: string;
  prefix?: string;
}

export interface ThemeCustomizerPopoverProps {
  appVersion: string;
  gatewayUrl: string;
  routePrefix?: string;
  showRoutePrefix?: boolean;
  routePrefixLabel?: string;
  quickPresets?: GatewayQuickPreset[];
  onApplyConnection: (url: string, prefix?: string) => void;
  onClearCache: () => void;
  onSuccessMessage?: (msg: string) => void;
}

export const ThemeCustomizerPopover: React.FC<ThemeCustomizerPopoverProps> = ({
  appVersion,
  gatewayUrl,
  routePrefix = '',
  showRoutePrefix = false,
  routePrefixLabel,
  quickPresets = [],
  onApplyConnection,
  onClearCache,
  onSuccessMessage,
}) => {
  const { t } = useTranslation();
  const { mt } = useMuiTranslator();
  const resolvedPrefixLabel =
    routePrefixLabel ||
    mt('theme_route_prefix', 'پیشوند مسیر (مثلاً diagnostics یا خالی)', 'Route Prefix (e.g. diagnostics or empty)');
  const {
    themeMode,
    presetKey,
    denseMode,
    toggleTheme,
    changePreset,
    toggleDenseMode,
  } = useThemeContext();

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [gwUrl, setGwUrl] = useState(gatewayUrl);
  const [prefix, setPrefix] = useState(routePrefix);

  const handleApplyUrl = () => {
    onApplyConnection(gwUrl, prefix);
    onSuccessMessage?.(`${t('gateway_target_url')}: ${gwUrl}`);
  };

  return (
    <>
      <Tooltip title={t('theme_customizer')}>
        <IconButton color="inherit" onClick={(e) => setAnchorEl(e.currentTarget)}>
          <PaletteRoundedIcon />
        </IconButton>
      </Tooltip>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box sx={{ p: 2.5, width: showRoutePrefix ? 340 : 320 }}>
          <Stack spacing={2}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {t('theme_customizer')}
              </Typography>
              <Button
                size="small"
                variant="outlined"
                onClick={toggleTheme}
                startIcon={
                  themeMode === 'day' ? <DarkModeRoundedIcon /> : <LightModeRoundedIcon />
                }
              >
                {themeMode === 'day' ? t('theme_night') : t('theme_day')}
              </Button>
            </Stack>

            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {Object.values(THEME_PRESETS).map((preset) => {
                const color = themeMode === 'day' ? preset.day.primary : preset.night.primary;
                const active = preset.id === presetKey;
                return (
                  <Button
                    key={preset.id}
                    size="small"
                    variant={active ? 'contained' : 'outlined'}
                    onClick={() => changePreset(preset.id)}
                    sx={{
                      borderColor: color,
                      bgcolor: active ? color : 'transparent',
                      color: active ? '#fff' : 'text.primary',
                    }}
                  >
                    {t(preset.labelKey)}
                  </Button>
                );
              })}
            </Stack>

            <FormControlLabel
              control={<Switch checked={denseMode} onChange={toggleDenseMode} />}
              label={t('theme_dense_mode')}
            />

            <Divider />

            <Stack spacing={1.2}>
              <Typography variant="caption" color="text.secondary">
                {t('gateway_target_url')}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ direction: 'ltr' }}>
                <TextField
                  size="small"
                  fullWidth
                  value={gwUrl}
                  onChange={(e) => setGwUrl(e.target.value)}
                />
                <Button size="small" variant="contained" onClick={handleApplyUrl}>
                  {t('apply_url')}
                </Button>
              </Stack>

              {showRoutePrefix && (
                <TextField
                  size="small"
                  fullWidth
                  label={resolvedPrefixLabel}
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  sx={{ direction: 'ltr' }}
                />
              )}

              {quickPresets.length > 0 && (
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {quickPresets.map((p) => (
                    <Button
                      key={p.label}
                      size="small"
                      variant="text"
                      onClick={() => {
                        setGwUrl(p.url);
                        if (p.prefix !== undefined) setPrefix(p.prefix);
                      }}
                    >
                      {p.label}
                    </Button>
                  ))}
                </Stack>
              )}
            </Stack>

            <Divider />

            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                {t('version_badge')}: v{appVersion}
              </Typography>
              <Button
                size="small"
                color="warning"
                startIcon={<DeleteSweepRoundedIcon />}
                onClick={onClearCache}
              >
                {t('clear_cache')}
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Popover>
    </>
  );
};

export default ThemeCustomizerPopover;
