import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  CircularProgress,
  FormControl,
  InputAdornment,
  ListSubheader,
  MenuItem,
  Select,
  SelectChangeEvent,
  TextField,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { normalizeLanguageSearchText } from '../languages/translationLanguageOptions';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { LanguageRecord } from './useLanguages';
import { LanguageFlag } from './LanguageFlag';

export interface LanguageSwitcherProps {
  compact?: boolean;
  languages: readonly LanguageRecord[];
  localizedLanguages?: readonly LanguageRecord[];
  extraLocalizedLanguages?: readonly LanguageRecord[];
  isLoading?: boolean;
  getDirection: (langCode: string) => 'rtl' | 'ltr';
  iranFlagSrc?: string;
  searchable?: boolean;
  onSearchLanguages?: (query: string) => Promise<readonly LanguageRecord[]>;
  onLanguageChanged?: (langCode: string, direction: 'rtl' | 'ltr') => void;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  compact = false,
  languages = [],
  localizedLanguages = [],
  extraLocalizedLanguages = [],
  isLoading = false,
  getDirection,
  iranFlagSrc,
  searchable = true,
  onSearchLanguages,
  onLanguageChanged,
}) => {
  const { i18n } = useTranslation();
  const currentLang = i18n.language || 'fa';
  const currentDirection = getDirection(currentLang);
  const [searchText, setSearchText] = useState('');
  const [remoteLanguages, setRemoteLanguages] = useState<readonly LanguageRecord[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);

  const handleChange = (event: SelectChangeEvent<string>) => {
    const newLang = event.target.value;
    const langInfo =
      languages.find((l) => l.languageCode === newLang) ||
      remoteLanguages.find((l) => l.languageCode === newLang);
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

  const itemsSource = useMemo(() => {
    const base =
      Array.isArray(localizedLanguages) && localizedLanguages.length > 0
        ? localizedLanguages
        : languages;
    if (remoteLanguages.length === 0) return base;
    const seen = new Set(base.map((l) => l.languageCode));
    return [...base, ...remoteLanguages.filter((l) => !seen.has(l.languageCode))];
  }, [localizedLanguages, languages, remoteLanguages]);

  const extraSearchMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const item of [...localizedLanguages, ...extraLocalizedLanguages]) {
      const code = normalizeLanguageCode(item?.languageCode, '');
      if (!code) continue;
      const arr = map.get(code) ?? [];
      if (item.languageName) arr.push(item.languageName);
      if (item.localizedLanguageNames) arr.push(item.localizedLanguageNames);
      if (item.languageCodeRegion) arr.push(item.languageCodeRegion);
      map.set(code, arr);
    }
    return map;
  }, [localizedLanguages, extraLocalizedLanguages]);

  const filteredItems = useMemo(() => {
    const q = normalizeLanguageSearchText(searchText);
    if (!q) return itemsSource;
    return itemsSource.filter((lang) => {
      const code = normalizeLanguageCode(lang?.languageCode, '');
      const rawLang = languages.find((l) => normalizeLanguageCode(l.languageCode, '') === code) || lang;
      const extra = extraSearchMap.get(code) ?? [];
      const parts = [
        lang.languageCode,
        lang.languageName,
        lang.localizedLanguageNames,
        rawLang.localizedLanguageNames,
        rawLang.languageName,
        rawLang.languageCodeRegion,
        ...extra,
      ].filter(Boolean);
      return parts.some((p) => normalizeLanguageSearchText(p).includes(q));
    });
  }, [itemsSource, languages, extraSearchMap, searchText]);

  useEffect(() => {
    if (!onSearchLanguages) return;
    const q = searchText.trim();
    if (!q || filteredItems.length > 0) {
      setRemoteLoading(false);
      return;
    }
    let cancelled = false;
    setRemoteLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await onSearchLanguages(q);
        if (!cancelled && Array.isArray(res)) {
          setRemoteLanguages(res);
        }
      } catch {
        // ignore search errors
      } finally {
        if (!cancelled) setRemoteLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchText, filteredItems.length, onSearchLanguages]);

  if (isLoading && languages.length === 0) {
    return <CircularProgress size={22} />;
  }

  const renderFlag = (rawLang: LanguageRecord) => (
    <LanguageFlag
      languageCode={rawLang.languageCode}
      regionCode={rawLang.languageCodeRegion}
      iranFlagSrc={iranFlagSrc}
      width={compact ? 24 : 28}
      height={compact ? 18 : 21}
      alt={rawLang.localizedLanguageNames || rawLang.languageName || rawLang.languageCode}
    />
  );

  const currentLangInfo =
    languages.find((l) => l.languageCode === currentLang) ||
    remoteLanguages.find((l) => l.languageCode === currentLang) ||
    languages[0];

  return (
    <FormControl size="small" sx={{ minWidth: compact ? 165 : 225 }}>
      <Select
        value={currentLang}
        onChange={handleChange}
        onClose={() => setSearchText('')}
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
          autoFocus: false,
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
        {searchable && (
          <ListSubheader
            sx={{
              bgcolor: 'background.paper',
              py: 1,
              px: 1.25,
              borderBottom: (th) => `1px solid ${th.palette.divider}`,
            }}
          >
            <TextField
              size="small"
              fullWidth
              autoFocus
              placeholder={currentLang === 'fa' ? 'جستجوی زبان...' : 'Search language...'}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon fontSize="small" />
                    </InputAdornment>
                  ),
                  endAdornment: remoteLoading ? <CircularProgress size={14} /> : null,
                },
              }}
            />
          </ListSubheader>
        )}

        {filteredItems.map((lang) => {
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
