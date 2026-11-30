import React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { THEME_PRESETS } from './theme';
import { useThemeContext } from './ThemeContext';
import SayyehBanLogo from './SayyehBanLogo';

export interface BrandLoaderProps {
  message?: string;
  logoSrc?: string;
}

export const BrandLoader: React.FC<BrandLoaderProps> = ({
  message = 'SayehBan...',
  logoSrc,
}) => {
  const { themeMode, presetKey } = useThemeContext();
  const preset = THEME_PRESETS[presetKey] || THEME_PRESETS.indigo;
  const tokens = themeMode === 'day' ? preset.day : preset.night;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2.5,
        bgcolor: tokens.bgDefault,
        color: themeMode === 'day' ? '#0F172A' : '#F1F5F9',
      }}
    >
      <SayyehBanLogo size={64} logoSrc={logoSrc} />
      <CircularProgress size={36} thickness={4} sx={{ color: tokens.primary }} />
      <Typography variant="body2" sx={{ color: themeMode === 'day' ? '#475569' : '#CBD5E1' }}>
        {message}
      </Typography>
    </Box>
  );
};

export default BrandLoader;
