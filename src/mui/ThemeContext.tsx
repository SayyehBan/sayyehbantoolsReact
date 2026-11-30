import React, { createContext, useContext, useMemo, useState } from 'react';
import { THEME_PRESETS } from './theme';

export type ThemeMode = 'day' | 'night';

export interface ThemeContextValue {
  themeMode: ThemeMode;
  presetKey: string;
  denseMode: boolean;
  toggleTheme: () => void;
  changePreset: (key: string) => void;
  toggleDenseMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface SayyehBanThemeProviderProps {
  children: React.ReactNode;
  storagePrefix?: string;
  defaultPreset?: string;
}

export const SayyehBanThemeProvider: React.FC<SayyehBanThemeProviderProps> = ({
  children,
  storagePrefix = 'sb_',
  defaultPreset = 'indigo',
}) => {
  const modeKey = `${storagePrefix}theme_mode`;
  const presetStorageKey = `${storagePrefix}theme_preset`;
  const denseKey = `${storagePrefix}theme_dense`;

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(modeKey);
      if (saved === 'day' || saved === 'night') return saved;
    }
    const hour = new Date().getHours();
    return hour >= 6 && hour < 18 ? 'day' : 'night';
  });

  const [presetKey, setPresetKey] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(presetStorageKey);
      if (saved && THEME_PRESETS[saved]) return saved;
    }
    return THEME_PRESETS[defaultPreset] ? defaultPreset : 'indigo';
  });

  const [denseMode, setDenseMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(denseKey) === 'true';
  });

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === 'day' ? 'night' : 'day';
      if (typeof window !== 'undefined') window.localStorage.setItem(modeKey, next);
      return next;
    });
  };

  const changePreset = (key: string) => {
    if (!THEME_PRESETS[key]) return;
    setPresetKey(key);
    if (typeof window !== 'undefined') window.localStorage.setItem(presetStorageKey, key);
  };

  const toggleDenseMode = () => {
    setDenseMode((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') window.localStorage.setItem(denseKey, String(next));
      return next;
    });
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      themeMode,
      presetKey,
      denseMode,
      toggleTheme,
      changePreset,
      toggleDenseMode,
    }),
    [themeMode, presetKey, denseMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeContext must be used inside SayyehBanThemeProvider');
  }
  return ctx;
}
