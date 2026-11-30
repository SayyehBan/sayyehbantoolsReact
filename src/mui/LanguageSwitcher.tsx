import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  CircularProgress,
  FormControl,
  MenuItem,
  Select,
  SelectChangeEvent,
  Typography,
} from '@mui/material';
import ReactCountryFlag from 'react-country-flag';
import { LanguageRecord } from './useLanguages';

export interface LanguageSwitcherProps {
  compact?: boolean;
  languages: readonly LanguageRecord[];
  localizedLanguages?: readonly LanguageRecord[];
  isLoading?: boolean;
  getDirection: (langCode: string) => 'rtl' | 'ltr';
  iranFlagSrc?: string;
  onLanguageChanged?: (langCode: string, direction: 'rtl' | 'ltr') => void;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  compact = false,
  languages = [],
  localizedLanguages = [],
  isLoading = false,
  getDirection,
  iranFlagSrc,
  onLanguageChanged,
}) => {
  const { i18n } = useTranslation();
  const currentLang = i18n.language || 'fa';
  const currentDirection = getDirection(currentLang);

  const handleChange = (event: SelectChangeEvent<string>) => {
    const newLang = event.target.value;
    const langInfo = languages.find((l) => l.languageCode === newLang);
    const newDir: 'rtl' | 'ltr' =
      langInfo?.textDirection?.toLowerCase() === 'rtl' ? 'rtl' : 'ltr';

    if (typeof window !== 'undefined') {
      window.localStorage.setItem('i18nextLng', newLang);
      window.localStorage.setItem('direction', newDir);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dir = newDir;
      document.documentElement.lang = newLang;
    }
    i18n.changeLanguage(newLang);
    onLanguageChanged?.(newLang, newDir);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const dir = window.localStorage.getItem('direction') || currentDirection || 'rtl';
    document.documentElement.dir = dir;
    document.documentElement.lang = currentLang;
  }, [currentLang, currentDirection]);

  if (isLoading && languages.length === 0) {
    return <CircularProgress size={22} />;
  }

  const getCountryCode = (region?: string) => {
    if (!region || !region.includes('-')) return 'UN';
    return region.split('-')[1].toUpperCase();
  };

  const renderFlag = (rawLang: LanguageRecord) => {
    const countryCode = getCountryCode(rawLang.languageCodeRegion);
    const flagStyle: React.CSSProperties = {
      width: compact ? 24 : 28,
      height: compact ? 18 : 21,
      borderRadius: 4,
      objectFit: 'cover',
      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
      flexShrink: 0,
    };

    if (iranFlagSrc && (countryCode === 'IR' || rawLang.languageCode === 'fa')) {
      return <img src={iranFlagSrc} alt="Iran" style={flagStyle} />;
    }

    return (
      <ReactCountryFlag
        countryCode={countryCode}
        svg
        style={flagStyle}
        aria-label={rawLang.localizedLanguageNames || rawLang.languageName || rawLang.languageCode}
      />
    );
  };

  const currentLangInfo =
    languages.find((l) => l.languageCode === currentLang) || languages[0];

  const itemsSource =
    Array.isArray(localizedLanguages) && localizedLanguages.length > 0
      ? localizedLanguages
      : languages;

  return (
    <FormControl size="small" sx={{ minWidth: compact ? 165 : 225 }}>
      <Select
        value={currentLang}
        onChange={handleChange}
        displayEmpty
        renderValue={() =>
          currentLangInfo ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                width: '100%',
              }}
            >
              {renderFlag(currentLangInfo)}
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                {currentLangInfo.localizedLanguageNames || currentLang}
              </Typography>
            </Box>
          ) : (
            currentLang
          )
        }
        MenuProps={{
          slotProps: { paper: { sx: { maxHeight: 420, mt: 1 } } },
        }}
        sx={{
          borderRadius: 2.5,
          bgcolor: 'background.paper',
          '& .MuiSelect-select': {
            display: 'flex',
            alignItems: 'center',
            py: 0.75,
          },
        }}
      >
        {itemsSource.map((lang) => {
          const rawLang =
            languages.find((l) => l.languageCode === lang.languageCode) || lang;
          const itemIsRtl = rawLang.textDirection?.toLowerCase() === 'rtl';

          return (
            <MenuItem
              key={lang.languageID || lang.languageCode}
              value={lang.languageCode}
              dir={itemIsRtl ? 'rtl' : 'ltr'}
              sx={{ py: 1.1 }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  gap: 1.5,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  {renderFlag(rawLang)}
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {rawLang.localizedLanguageNames || lang.languageName}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  {lang.languageCode?.toUpperCase()}
                </Typography>
              </Box>
            </MenuItem>
          );
        })}
      </Select>
    </FormControl>
  );
};

export default LanguageSwitcher;
