import React from 'react';
import { Box, SxProps, Theme } from '@mui/material';
import { THEME_PRESETS } from './theme';
import { useThemeContext } from './ThemeContext';

const DEFAULT_SHIELD_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="black" d="M32 4L10 13v16c0 14.4 9.4 27.9 22 31 12.6-3.1 22-16.6 22-31V13L32 4zm0 11l13 5.5v8.5c0 9.6-5.9 18.6-13 21.1-7.1-2.5-13-11.5-13-21.1v-8.5L32 15z"/></svg>'
  );

export interface SayyehBanLogoProps {
  size?: number | Record<string, number>;
  alt?: string;
  logoSrc?: string;
  sx?: SxProps<Theme>;
}

export const SayyehBanLogo: React.FC<SayyehBanLogoProps> = ({
  size = 38,
  alt = 'SayehBan',
  logoSrc = DEFAULT_SHIELD_SVG,
  sx = {},
}) => {
  const { themeMode, presetKey } = useThemeContext();
  const preset = THEME_PRESETS[presetKey] || THEME_PRESETS.indigo;
  const tokens = themeMode === 'day' ? preset.day : preset.night;
  const startColor = themeMode === 'day' ? tokens.primary : tokens.primaryLight;
  const endColor = tokens.secondary;

  return (
    <Box
      role="img"
      aria-label={alt}
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        background: `linear-gradient(135deg, ${startColor} 0%, ${endColor} 100%)`,
        WebkitMaskImage: `url("${logoSrc}")`,
        maskImage: `url("${logoSrc}")`,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        filter:
          themeMode === 'day'
            ? 'drop-shadow(0 2px 6px rgba(15, 23, 42, 0.12))'
            : 'drop-shadow(0 2px 8px rgba(56, 189, 248, 0.25))',
        transition: 'background 0.25s ease, filter 0.25s ease',
        ...sx,
      }}
    />
  );
};

export default SayyehBanLogo;
