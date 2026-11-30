import createCache from '@emotion/cache';
import { createTheme, Theme, useMediaQuery } from '@mui/material';
import { prefixer } from 'stylis';
import rtlPluginModule from 'stylis-plugin-rtl';

const rtlPlugin =
  typeof rtlPluginModule === 'function'
    ? rtlPluginModule
    : (rtlPluginModule as any)?.default;

export const cacheRtl = createCache({
  key: 'mui-rtl',
  stylisPlugins: rtlPlugin ? [prefixer, rtlPlugin] : [prefixer],
});

export const cacheLtr = createCache({
  key: 'mui-ltr',
  stylisPlugins: [prefixer],
});

const rtlFont = "'Vazirmatn', 'B Yekan', 'IRANSansX', Tahoma, sans-serif";
const ltrFont = "'Inter', 'Roboto', -apple-system, BlinkMacSystemFont, sans-serif";
export const MONO_FONT = "'JetBrains Mono', 'Fira Code', Consolas, monospace";

export interface ThemePresetPalette {
  primary: string;
  primaryLight: string;
  secondary: string;
  bgDefault: string;
  bgPaper: string;
  surfaceMuted: string;
  border: string;
}

export interface ThemePreset {
  id: string;
  labelKey: string;
  day: ThemePresetPalette;
  night: ThemePresetPalette;
}

export const THEME_PRESETS: Record<string, ThemePreset> = {
  indigo: {
    id: 'indigo',
    labelKey: 'theme_preset_indigo',
    day: {
      primary: '#3730A3',
      primaryLight: '#6366F1',
      secondary: '#0EA5E9',
      bgDefault: '#F3F6FB',
      bgPaper: '#FFFFFF',
      surfaceMuted: '#EEF2FF',
      border: 'rgba(55, 48, 163, 0.12)',
    },
    night: {
      primary: '#6366F1',
      primaryLight: '#818CF8',
      secondary: '#38BDF8',
      bgDefault: '#0B1120',
      bgPaper: '#111A2E',
      surfaceMuted: '#17223B',
      border: 'rgba(129, 140, 248, 0.18)',
    },
  },
  emerald: {
    id: 'emerald',
    labelKey: 'theme_preset_emerald',
    day: {
      primary: '#047857',
      primaryLight: '#10B981',
      secondary: '#0284C7',
      bgDefault: '#F0F7F4',
      bgPaper: '#FFFFFF',
      surfaceMuted: '#ECFDF5',
      border: 'rgba(4, 120, 87, 0.14)',
    },
    night: {
      primary: '#10B981',
      primaryLight: '#34D399',
      secondary: '#38BDF8',
      bgDefault: '#071512',
      bgPaper: '#0E221D',
      surfaceMuted: '#132E27',
      border: 'rgba(52, 211, 153, 0.18)',
    },
  },
  cyan: {
    id: 'cyan',
    labelKey: 'theme_preset_cyan',
    day: {
      primary: '#0E7490',
      primaryLight: '#06B6D4',
      secondary: '#6366F1',
      bgDefault: '#EFF7FA',
      bgPaper: '#FFFFFF',
      surfaceMuted: '#ECFEFF',
      border: 'rgba(14, 116, 144, 0.14)',
    },
    night: {
      primary: '#22D3EE',
      primaryLight: '#67E8F9',
      secondary: '#818CF8',
      bgDefault: '#07131B',
      bgPaper: '#0F1E2A',
      surfaceMuted: '#162A3A',
      border: 'rgba(34, 211, 238, 0.18)',
    },
  },
  amber: {
    id: 'amber',
    labelKey: 'theme_preset_amber',
    day: {
      primary: '#B45309',
      primaryLight: '#F59E0B',
      secondary: '#0F766E',
      bgDefault: '#FAF6F0',
      bgPaper: '#FFFFFF',
      surfaceMuted: '#FFFBEB',
      border: 'rgba(180, 83, 9, 0.14)',
    },
    night: {
      primary: '#F59E0B',
      primaryLight: '#FBBF24',
      secondary: '#2DD4BF',
      bgDefault: '#14110B',
      bgPaper: '#1F1A12',
      surfaceMuted: '#2B2418',
      border: 'rgba(251, 191, 36, 0.2)',
    },
  },
};

export function createAppTheme(
  direction: 'rtl' | 'ltr' = 'rtl',
  mode: 'day' | 'night' = 'night',
  presetKey = 'indigo',
  dense = false
) {
  const isRtl = direction === 'rtl';
  const isDay = mode === 'day';
  const preset = THEME_PRESETS[presetKey] || THEME_PRESETS.indigo;
  const tokens = isDay ? preset.day : preset.night;

  return createTheme({
    direction: isRtl ? 'rtl' : 'ltr',
    palette: {
      mode: isDay ? 'light' : 'dark',
      primary: {
        main: tokens.primary,
        light: tokens.primaryLight,
        contrastText: isDay ? '#FFFFFF' : '#071019',
      },
      secondary: {
        main: tokens.secondary,
        contrastText: '#FFFFFF',
      },
      background: {
        default: tokens.bgDefault,
        paper: tokens.bgPaper,
      },
      text: {
        primary: isDay ? '#0F172A' : '#F1F5F9',
        secondary: isDay ? '#475569' : '#CBD5E1',
      },
      success: { main: isDay ? '#16A34A' : '#22C55E' },
      warning: { main: isDay ? '#D97706' : '#F59E0B' },
      error: { main: isDay ? '#DC2626' : '#EF4444' },
      info: { main: isDay ? '#0284C7' : '#38BDF8' },
      divider: tokens.border,
    },
    shape: {
      borderRadius: dense ? 10 : 14,
    },
    typography: {
      fontFamily: isRtl ? rtlFont : ltrFont,
      h4: { fontWeight: 800, letterSpacing: '-0.01em' },
      h5: { fontWeight: 700 },
      h6: { fontWeight: 700 },
      button: { fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            fontFamily: isRtl ? rtlFont : ltrFont,
            backgroundColor: tokens.bgDefault,
            color: isDay ? '#0F172A' : '#F1F5F9',
            transition: 'background-color 0.25s ease, color 0.25s ease',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            border: `1px solid ${tokens.border}`,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            border: `1px solid ${tokens.border}`,
            boxShadow: isDay
              ? '0 6px 24px rgba(15, 23, 42, 0.06)'
              : '0 10px 32px rgba(0, 0, 0, 0.35)',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            textTransform: 'none',
          },
        },
      },
    },
  });
}

export function useIsMobile_sm(theme: Theme): boolean {
  return useMediaQuery(theme.breakpoints.down('sm'));
}

export function useIsTablet_sm_md(theme: Theme): boolean {
  return useMediaQuery(theme.breakpoints.between('sm', 'md'));
}

export function useIsDesktop_md(theme: Theme): boolean {
  return useMediaQuery(theme.breakpoints.up('md'));
}

export function useLargeScreen_lg(theme: Theme): boolean {
  return useMediaQuery(theme.breakpoints.up('lg'));
}
