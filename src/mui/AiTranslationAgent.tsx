import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Fab,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  Switch,
  FormControlLabel,
} from '@mui/material';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import ScienceRoundedIcon from '@mui/icons-material/ScienceRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import CloudDownloadRoundedIcon from '@mui/icons-material/CloudDownloadRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  AI_PROVIDER_PRESETS,
  AiAgentProfile,
  AiProviderType,
  AiTranslatedEntryResult,
  AiTranslationInputItem,
  DEFAULT_AI_PROFILES_STORAGE_KEY,
  OllamaDetectionResult,
  UnslothDetectionResult,
  createAiProfile,
  detectLocalOllama,
  detectLocalUnsloth,
  fetchLanguageDbKeysForAgent,
  loadAiProfiles,
  resolveItemSourceText,
  saveAiProfiles,
  saveAiTranslationsToLanguageDb,
  testAiConnection,
  translateItemsDirect,
} from '../ai/aiTranslationClient';
import { SUPPORTED_LANGUAGES_FALLBACK } from '../languages/supportedLanguages';
import {
  buildTranslationLanguageOptions,
  normalizeLanguageSearchText,
} from '../languages/translationLanguageOptions';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { LanguageRecord } from './useLanguages';
import { LanguageFlag } from './LanguageFlag';
import { SayyehBanPagination } from './SayyehBanPagination';
import { SayyehBanSelect } from './SayyehBanSelect';
import { TranslationLanguageSelect } from './TranslationLanguageSelect';
import { useMuiTranslator } from './muiI18n';
import { errorMessage, successMessage, warningMessage } from '../utilities/messages';

export interface AiTranslationAgentProps {
  /** 'floating' adds a FAB + dialog anywhere on the site; 'dialog' is controlled; 'inline' embeds directly */
  variant?: 'floating' | 'dialog' | 'inline';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
  /** Existing language codes available in the project */
  languages?: readonly LanguageRecord[];
  /** Optional localized language names for searching in active UI language */
  localizedLanguages?: readonly LanguageRecord[];
  /** Additional localized names (e.g. English/Persian) for cross-language search */
  extraLocalizedLanguages?: readonly LanguageRecord[];
  /** Current active language in the UI or studio — becomes the default source language */
  activeLanguage?: string;
  /** Optional items from a table/grid/page for single or multi-item selection */
  items?: AiTranslationInputItem[];
  /** Keys pre-selected when opening from a table/grid */
  preselectedKeys?: string[];
  /** Storage key in localStorage for the user's personal AI accounts */
  storageKey?: string;
  /** Optional API Gateway base URL for auto-loading service keys & fallback saving across other React sites. */
  gatewayUrl?: string;
  /** Active React service code (e.g. "react-api-calendar", "react-ip-addresses", "react-api-language"). */
  serviceCode?: string;
  /** Optional path prefix before /api/I18nTranslations (e.g. "language"). */
  languagePrefix?: string;
  /** Optional Bearer JWT token for API_Language requests. */
  token?: string | null;
  /** Whether AI-generated translations default to Approved (false = Pending review before locking against delete). */
  defaultApproveOnSave?: boolean;
  /** Callback to save all translated entries at once according to existing language codes */
  onSaveTranslations?: (
    entries: AiTranslatedEntryResult[],
    context: {
      sourceLanguage: string;
      targetLanguages: string[];
      providerType: AiProviderType;
      modelName: string;
      isApproved: boolean;
      applyToAllSharedServices: boolean;
    }
  ) => Promise<void | { savedCount?: number; message?: string }>;
  title?: string;
  fabLabel?: string;
  fabBottom?: number;
  iranFlagSrc?: string;
}

const PROVIDER_ORDER: AiProviderType[] = ['gemini', 'openai', 'grok', 'deepseek', 'ollama', 'unsloth', 'custom'];
const TOP_TARGET_LANGS = ['fa', 'en', 'ar', 'tr', 'de', 'fr', 'es', 'ru', 'zh', 'ja'];

export const AiTranslationAgent: React.FC<AiTranslationAgentProps> = ({
  variant = 'floating',
  open: controlledOpen,
  onOpenChange,
  onClose,
  languages,
  localizedLanguages = [],
  extraLocalizedLanguages = [],
  activeLanguage = 'fa',
  items = [],
  preselectedKeys,
  storageKey = DEFAULT_AI_PROFILES_STORAGE_KEY,
  gatewayUrl,
  serviceCode,
  languagePrefix,
  token,
  defaultApproveOnSave = false,
  onSaveTranslations,
  title,
  fabLabel,
  fabBottom = 24,
  iranFlagSrc,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
    if (!next) onClose?.();
  };

  const resolvedLanguages = useMemo<readonly LanguageRecord[]>(() => {
    if (Array.isArray(languages) && languages.length > 0) return languages;
    return SUPPORTED_LANGUAGES_FALLBACK;
  }, [languages]);

  const normalizedActiveLang = normalizeLanguageCode(activeLanguage || 'fa');
  const { mt } = useMuiTranslator(normalizedActiveLang);
  const resolvedTitle = title || mt('ai_agent_title', 'دستیار مستقیم ترجمه هوشمند (AI Agent)', 'Direct AI Translation Agent');
  const resolvedFabLabel = fabLabel || mt('ai_agent_fab_label', 'AI مترجم مستقیم', 'Direct AI Translator');

  // Auto-loaded DB items when host page didn't pass explicit items
  const [remoteItems, setRemoteItems] = useState<AiTranslationInputItem[]>([]);
  const [extraLangTexts, setExtraLangTexts] = useState<Record<string, Record<string, string>>>({});
  const fetchedSourceLangsRef = useRef<Set<string>>(new Set());
  const [loadingRemoteItems, setLoadingRemoteItems] = useState(false);
  const [saveAsApproved, setSaveAsApproved] = useState<boolean>(defaultApproveOnSave);
  const [applyToAllSharedServices, setApplyToAllSharedServices] = useState<boolean>(true);
  const effectiveItems = useMemo(() => {
    const base = items.length > 0 ? items : remoteItems;
    const extraKeys = Object.keys(extraLangTexts);
    if (extraKeys.length === 0) return base;
    return base.map((it) => {
      let merged: Record<string, string> | undefined;
      for (const langKey of extraKeys) {
        const val = extraLangTexts[langKey]?.[it.key];
        if (val) {
          if (!merged) merged = { ...(it.textByLang || {}) };
          merged[langKey] = val;
        }
      }
      return merged ? { ...it, textByLang: merged } : it;
    });
  }, [items, remoteItems, extraLangTexts]);

  const loadRemoteServiceKeys = async (onlyMissing = true) => {
    if (!gatewayUrl) return;
    setLoadingRemoteItems(true);
    try {
      const loaded = await fetchLanguageDbKeysForAgent({
        gatewayUrl,
        serviceCode: serviceCode || 'all',
        languageCode: targetLangs[0] || 'en',
        onlyMissing,
        pageSize: 100,
        languagePrefix,
        token,
      });
      setRemoteItems(loaded);
      if (loaded.length > 0) {
        setInputMode(0);
        setSelectedKeys(loaded.slice(0, 15).map((x) => x.key));
      } else {
        warningMessage(
          mt(
            'ai_agent_no_missing_found',
            'کلید ترجمه‌نشده‌ای برای این سرویس یافت نشد؛ حالت همه کلیدها یا متن آزاد را امتحان کنید.',
            'No missing keys found for this service; try loading all keys or free text.'
          )
        );
      }
    } catch (err: any) {
      errorMessage(
        err?.message ||
          mt(
            'ai_agent_err_fetch_keys',
            'خطا در دریافت کلیدها از LanguageDB',
            'Failed to load keys from LanguageDB'
          )
      );
    } finally {
      setLoadingRemoteItems(false);
    }
  };

  // Personal AI profiles stored locally per user
  const [profiles, setProfiles] = useState<AiAgentProfile[]>(() => loadAiProfiles(storageKey));
  const [selectedProfileId, setSelectedProfileId] = useState<string>(() => {
    const loaded = loadAiProfiles(storageKey);
    return loaded.find((p) => p.isDefault)?.id || loaded[0]?.id || '';
  });
  const [showAccountPanel, setShowAccountPanel] = useState(() => loadAiProfiles(storageKey).length === 0);
  const [editingProfile, setEditingProfile] = useState<AiAgentProfile>(() =>
    createAiProfile('gemini', { isDefault: true })
  );
  const [testingConn, setTestingConn] = useState(false);
  const [ollamaInfo, setOllamaInfo] = useState<OllamaDetectionResult | null>(null);
  const [checkingOllama, setCheckingOllama] = useState(false);
  const [unslothInfo, setUnslothInfo] = useState<UnslothDetectionResult | null>(null);
  const [checkingUnsloth, setCheckingUnsloth] = useState(false);

  const probeOllama = async (customUrl?: string) => {
    setCheckingOllama(true);
    try {
      const info = await detectLocalOllama({
        baseUrl: customUrl,
        gatewayUrl,
        languagePrefix,
        token,
        uiLanguage: normalizedActiveLang,
        localize: mt,
      });
      setOllamaInfo(info);
      if (info.available && info.models.length > 0) {
        setProfiles((prev) => {
          const hasOllama = prev.some((p) => p.providerType === 'ollama');
          if (hasOllama) return prev;
          const autoOllama = createAiProfile('ollama', {
            baseUrl: info.baseUrl,
            modelName: info.models[0],
            accountLabel: info.via === 'backend' ? 'Ollama (Server)' : 'Ollama (Local)',
            isDefault: prev.length === 0,
          });
          const next = [...prev, autoOllama];
          saveAiProfiles(next, storageKey);
          setSelectedProfileId((cur) => cur || autoOllama.id);
          return next;
        });
      }
    } finally {
      setCheckingOllama(false);
    }
  };

  const probeUnsloth = async (customUrl?: string, apiKey?: string) => {
    setCheckingUnsloth(true);
    try {
      const info = await detectLocalUnsloth({
        baseUrl: customUrl,
        apiKey,
        gatewayUrl,
        languagePrefix,
        token,
        uiLanguage: normalizedActiveLang,
        localize: mt,
      });
      setUnslothInfo(info);
      if (info.available && info.models.length > 0) {
        setProfiles((prev) => {
          const hasUnsloth = prev.some((p) => p.providerType === 'unsloth');
          if (hasUnsloth) return prev;
          const autoUnsloth = createAiProfile('unsloth', {
            baseUrl: info.baseUrl,
            modelName: info.models[0],
            accountLabel: info.via === 'backend' ? 'Unsloth (Server)' : 'Unsloth (Local)',
            isDefault: false,
          });
          const next = [...prev, autoUnsloth];
          saveAiProfiles(next, storageKey);
          return next;
        });
      }
    } finally {
      setCheckingUnsloth(false);
    }
  };

  useEffect(() => {
    if (isOpen || variant === 'inline') {
      probeOllama();
      probeUnsloth();
    }
  }, [isOpen, variant, gatewayUrl]);

  // Translation state
  const [sourceLang, setSourceLang] = useState<string>(normalizedActiveLang);
  const [sourceOverridden, setSourceOverridden] = useState(false);
  const [targetLangs, setTargetLangs] = useState<string[]>(() =>
    ['fa', 'en', 'ar', 'tr'].filter((c) => c !== normalizedActiveLang)
  );
  const [langSearch, setLangSearch] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [inputMode, setInputMode] = useState<number>(() => (effectiveItems.length > 0 ? 0 : 1));
  const [itemSearch, setItemSearch] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [manualText, setManualText] = useState(() =>
    normalizedActiveLang === 'fa'
      ? 'welcome_msg=خوش آمدید {{name}}\nsave_changes=ذخیره تغییرات'
      : 'welcome_msg=Welcome {{name}}\nsave_changes=Save changes'
  );

  // Results & progress
  const [translating, setTranslating] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [savingAll, setSavingAll] = useState(false);
  const [results, setResults] = useState<AiTranslatedEntryResult[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [resultsSearch, setResultsSearch] = useState('');
  const [resultsPage, setResultsPage] = useState(0);
  const [resultsPageSize, setResultsPageSize] = useState(10);

  // Automatically follow whichever language the user is currently on
  useEffect(() => {
    if (!sourceOverridden) {
      setSourceLang(normalizedActiveLang);
      setTargetLangs((prev) => prev.filter((c) => c !== normalizedActiveLang));
    }
  }, [normalizedActiveLang, sourceOverridden]);

  // Fetch LanguageDB translations when sourceLang switches to a non-fa/en language so Default Text (lang) shows real DB translations
  useEffect(() => {
    const lang = normalizeLanguageCode(sourceLang || 'fa');
    const baseCount = items.length > 0 ? items.length : remoteItems.length;
    if (
      !gatewayUrl ||
      lang === 'fa' ||
      lang === 'en' ||
      baseCount === 0 ||
      (variant === 'dialog' && !isOpen) ||
      fetchedSourceLangsRef.current.has(lang)
    ) {
      return;
    }

    fetchedSourceLangsRef.current.add(lang);
    let cancelled = false;
    fetchLanguageDbKeysForAgent({
      gatewayUrl,
      serviceCode: serviceCode || 'all',
      languageCode: lang,
      onlyMissing: false,
      pageSize: Math.max(100, baseCount),
      languagePrefix,
      token,
    })
      .then((loaded) => {
        if (cancelled || loaded.length === 0) return;
        const mapForLang: Record<string, string> = {};
        for (const row of loaded) {
          const val = row.textByLang?.[lang];
          if (val && val.trim()) mapForLang[row.key] = val.trim();
        }
        if (Object.keys(mapForLang).length > 0) {
          setExtraLangTexts((prev) => ({
            ...prev,
            [lang]: { ...(prev[lang] || {}), ...mapForLang },
          }));
        }
      })
      .catch(() => {
        fetchedSourceLangsRef.current.delete(lang);
      });

    return () => {
      cancelled = true;
    };
  }, [sourceLang, gatewayUrl, serviceCode, languagePrefix, token, items.length, remoteItems.length, variant, isOpen]);

  // Sync preselected keys or items changes
  useEffect(() => {
    if (effectiveItems.length > 0) {
      setInputMode(0);
      if (preselectedKeys && preselectedKeys.length > 0) {
        setSelectedKeys(preselectedKeys);
      } else if (selectedKeys.length === 0) {
        setSelectedKeys(effectiveItems.slice(0, 10).map((i) => i.key));
      }
    }
  }, [effectiveItems, preselectedKeys]);

  const activeProfile = useMemo(
    () =>
      profiles.find((p) => p.id === selectedProfileId) ||
      profiles.find((p) => p.isDefault) ||
      profiles[0] ||
      null,
    [profiles, selectedProfileId]
  );

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return effectiveItems;
    return effectiveItems.filter((it) => {
      const resolved = resolveItemSourceText(it, sourceLang).toLowerCase();
      return (
        it.key.toLowerCase().includes(q) ||
        resolved.includes(q) ||
        (it.category || '').toLowerCase().includes(q)
      );
    });
  }, [effectiveItems, itemSearch, sourceLang]);

  const targetLanguageOptions = useMemo(
    () =>
      buildTranslationLanguageOptions({
        languages: resolvedLanguages,
        localizedLanguages,
        extraLocalizedLanguages,
        showAllLanguages: true,
      }).options.filter((opt) => opt.code !== sourceLang),
    [resolvedLanguages, localizedLanguages, extraLocalizedLanguages, sourceLang]
  );

  const filteredTargetLanguages = useMemo(() => {
    const q = normalizeLanguageSearchText(langSearch);
    if (!q) return targetLanguageOptions;
    return targetLanguageOptions.filter((opt) =>
      normalizeLanguageSearchText(opt.searchText).includes(q)
    );
  }, [targetLanguageOptions, langSearch]);

  const persistProfiles = (next: AiAgentProfile[]) => {
    setProfiles(next);
    saveAiProfiles(next, storageKey);
  };

  const handleApplyPreset = (pt: AiProviderType) => {
    const preset = AI_PROVIDER_PRESETS[pt];
    setEditingProfile((prev) => ({
      ...prev,
      providerType: pt,
      displayName: preset.label,
      baseUrl: preset.defaultBaseUrl,
      modelName: preset.defaultModel,
      authMode: preset.defaultAuthMode,
    }));
  };

  const handleSaveProfile = () => {
    const preset = AI_PROVIDER_PRESETS[editingProfile.providerType] || AI_PROVIDER_PRESETS.gemini;
    if (preset.requiresApiKey !== false && !editingProfile.apiKey.trim()) {
      errorMessage(
        mt(
          'ai_agent_err_api_key_required',
          'کلید API یا توکن اتصال هوش مصنوعی وارد نشده است.',
          'API key or token for the AI connection is required.'
        )
      );
      return;
    }
    const clean: AiAgentProfile = {
      ...editingProfile,
      apiKey: editingProfile.apiKey.trim(),
      baseUrl: editingProfile.baseUrl.trim() || preset.defaultBaseUrl,
      modelName: editingProfile.modelName.trim() || preset.defaultModel,
      displayName: editingProfile.displayName.trim() || preset.label,
    };

    let next = profiles.some((p) => p.id === clean.id)
      ? profiles.map((p) => (p.id === clean.id ? clean : p))
      : [...profiles, clean];

    if (clean.isDefault || next.length === 1) {
      next = next.map((p) => ({ ...p, isDefault: p.id === clean.id }));
    }

    persistProfiles(next);
    setSelectedProfileId(clean.id);
    setShowAccountPanel(false);
    successMessage(
      mt(
        'ai_agent_profile_saved',
        'اکانت هوش مصنوعی با موفقیت در مرورگر شما ذخیره شد.',
        'AI account saved successfully in your browser.'
      )
    );
  };

  const handleDeleteProfile = (id: string) => {
    const next = profiles.filter((p) => p.id !== id);
    persistProfiles(next);
    if (selectedProfileId === id) {
      setSelectedProfileId(next[0]?.id || '');
    }
  };

  const handleTestProfile = async (prof: AiAgentProfile) => {
    setTestingConn(true);
    const res = await testAiConnection(
      prof,
      fetch,
      { gatewayUrl, languagePrefix, token },
      { uiLanguage: normalizedActiveLang, localize: mt }
    );
    setTestingConn(false);

    const updated = profiles.map((p) =>
      p.id === prof.id
        ? { ...p, lastStatus: res.message, lastTestedAt: new Date().toISOString() }
        : p
    );
    if (profiles.some((p) => p.id === prof.id)) {
      persistProfiles(updated);
    }

    if (res.success) successMessage(`${res.message} (${res.latencyMs}ms)`);
    else errorMessage(res.message);
  };

  const buildInputItems = (): AiTranslationInputItem[] => {
    if (inputMode === 0 && effectiveItems.length > 0) {
      const selectedSet = new Set(selectedKeys);
      return effectiveItems
        .filter((it) => selectedSet.has(it.key))
        .map((it) => ({
          ...it,
          text: resolveItemSourceText(it, sourceLang),
        }));
    }

    return manualText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const eq = line.indexOf('=');
        const key = eq > 0 ? line.slice(0, eq).trim() : `item_${idx + 1}`;
        const text = eq > 0 ? line.slice(eq + 1).trim() : line;
        return {
          key,
          text,
          defaultFa: sourceLang === 'fa' ? text : undefined,
          defaultEn: sourceLang === 'en' ? text : undefined,
          textByLang: { [sourceLang]: text },
        };
      });
  };

  const handleTranslate = async () => {
    const fallbackPreset = AI_PROVIDER_PRESETS[editingProfile.providerType] || AI_PROVIDER_PRESETS.gemini;
    const canUseEditing =
      fallbackPreset.requiresApiKey === false || Boolean(editingProfile.apiKey.trim());
    const profileToUse = activeProfile || (canUseEditing ? editingProfile : null);
    const activePreset = profileToUse
      ? AI_PROVIDER_PRESETS[profileToUse.providerType] || AI_PROVIDER_PRESETS.gemini
      : null;

    if (!profileToUse || (activePreset?.requiresApiKey !== false && !profileToUse.apiKey.trim())) {
      setShowAccountPanel(true);
      warningMessage(
        mt(
          'ai_agent_warn_connect_provider',
          'ابتدا یکی از سرویس‌های هوش مصنوعی (Gemini / ChatGPT / Grok / DeepSeek / Ollama) را متصل کنید.',
          'First connect one of the AI providers (Gemini / ChatGPT / Grok / DeepSeek / Ollama).'
        )
      );
      return;
    }

    const inputItems = buildInputItems();
    if (inputItems.length === 0) {
      warningMessage(
        mt(
          'ai_agent_err_select_items',
          'حداقل یک مورد برای ترجمه انتخاب یا وارد کنید.',
          'Please select or enter at least one item to translate.'
        )
      );
      return;
    }
    if (targetLangs.length === 0) {
      warningMessage(
        mt(
          'sb_trans_err_select_targets',
          'حداقل یک زبان خروجی انتخاب کنید.',
          'Please select at least one target language.'
        )
      );
      return;
    }

    setTranslating(true);
    setProgressPct(5);
    setWarnings([]);

    try {
      const out = await translateItemsDirect(profileToUse, {
        sourceLanguage: sourceLang,
        targetLanguages: targetLangs,
        items: inputItems,
        customPrompt,
        gatewayUrl,
        languagePrefix,
        token,
        uiLanguage: normalizedActiveLang,
        localize: mt,
        onProgress: ({ completedSteps, totalSteps }) => {
          setProgressPct(Math.round((completedSteps / Math.max(1, totalSteps)) * 100));
        },
      });
      setResults(out.entries);
      setWarnings(out.warnings);
      if (out.entries.length > 0) {
        successMessage(
          mt(
            'ai_agent_translate_ready',
            '{{count}} ترجمه مستقیم توسط {{provider}} آماده شد.',
            '{{count}} direct translation(s) prepared by {{provider}}.',
            {
              count: out.entries.length,
              provider: AI_PROVIDER_PRESETS[out.providerType].shortLabel,
            }
          )
        );
      } else {
        warningMessage(
          mt(
            'ai_agent_warn_no_translations',
            'هیچ ترجمه‌ای تولید نشد. جزئیات هشدارها را بررسی کنید.',
            'No translations were produced. Check the warning details.'
          )
        );
      }
    } catch (err: any) {
      errorMessage(
        err?.message ||
          mt(
            'ai_agent_err_translate_failed',
            'خطا در ترجمه مستقیم هوش مصنوعی.',
            'Direct AI translation failed.'
          )
      );
    } finally {
      setTranslating(false);
    }
  };

  const handleEditResultText = (key: string, languageCode: string, nextText: string) => {
    setResults((prev) =>
      prev.map((row) =>
        row.key === key && row.languageCode === languageCode
          ? { ...row, translatedText: nextText }
          : row
      )
    );
  };

  const filteredResults = useMemo(() => {
    const q = normalizeLanguageSearchText(resultsSearch);
    if (!q) return results;
    return results.filter((row) => {
      const hay = normalizeLanguageSearchText(
        `${row.key} ${row.languageCode} ${row.sourceText} ${row.translatedText}`
      );
      return hay.includes(q);
    });
  }, [results, resultsSearch]);

  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(filteredResults.length / resultsPageSize) - 1);
    if (resultsPage > maxPage) {
      setResultsPage(maxPage);
    }
  }, [filteredResults.length, resultsPageSize, resultsPage]);

  const pagedResults = useMemo(
    () =>
      filteredResults.slice(
        resultsPage * resultsPageSize,
        resultsPage * resultsPageSize + resultsPageSize
      ),
    [filteredResults, resultsPage, resultsPageSize]
  );

  const handlePrepareManualRows = () => {
    const inputItems = buildInputItems();
    if (inputItems.length === 0) {
      warningMessage(
        mt(
          'ai_agent_err_select_items',
          'حداقل یک مورد برای ترجمه انتخاب یا وارد کنید.',
          'Please select or enter at least one item to translate.'
        )
      );
      return;
    }
    if (targetLangs.length === 0) {
      warningMessage(
        mt(
          'sb_trans_err_select_targets',
          'حداقل یک زبان خروجی انتخاب کنید.',
          'Please select at least one target language.'
        )
      );
      return;
    }
    const generated: AiTranslatedEntryResult[] = [];
    for (const item of inputItems) {
      const srcText = resolveItemSourceText(item, sourceLang);
      for (const tgt of targetLangs) {
        const existingTarget = item.textByLang?.[tgt] || '';
        generated.push({
          key: item.key,
          languageCode: tgt,
          sourceText: srcText,
          translatedText: existingTarget,
          isParameterized: srcText.includes('{{'),
          missingPlaceholders: [],
          placeholderValid: true,
          category: item.category,
          defaultFa: item.defaultFa || (sourceLang === 'fa' ? srcText : ''),
          defaultEn: item.defaultEn || (sourceLang === 'en' ? srcText : ''),
          serviceCodes: item.serviceCodes,
        });
      }
    }
    setResults(generated);
    setWarnings([]);
    successMessage(
      mt(
        'ai_agent_manual_ready',
        'جدول ترجمه دستی برای {{count}} مورد آماده شد؛ متن ترجمه‌ها را وارد و ذخیره کنید.',
        'Prepared manual translation grid ({{count}} rows); enter translations and save.',
        { count: generated.length }
      )
    );
  };

  const handleSaveAllAtOnce = async () => {
    if (results.length === 0) return;
    const prof = activeProfile || editingProfile;
    const ctxPayload = {
      sourceLanguage: sourceLang,
      targetLanguages: targetLangs,
      providerType: prof.providerType,
      modelName: prof.modelName,
      isApproved: saveAsApproved,
      applyToAllSharedServices,
    };

    if (!onSaveTranslations && !gatewayUrl) {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(JSON.stringify(results, null, 2));
        successMessage(
          mt(
            'ai_agent_copied_clipboard',
            'خروجی ترجمه‌ها در کلیپ‌بورد کپی شد (ذخیره‌ساز سفارشی برای این صفحه تعریف نشده است).',
            'Translations copied to clipboard (no custom save handler configured for this page).'
          )
        );
      }
      return;
    }

    setSavingAll(true);
    try {
      const resp = onSaveTranslations
        ? await onSaveTranslations(results, ctxPayload)
        : await saveAiTranslationsToLanguageDb({
            gatewayUrl: gatewayUrl!,
            serviceCode: serviceCode || 'sayyehbantools',
            languagePrefix,
            token,
            entries: results,
            context: ctxPayload,
            uiLanguage: normalizedActiveLang,
            localize: mt,
          });
      // Reflect newly saved translations immediately in source-language preview & cache
      setExtraLangTexts((prev) => {
        const next: Record<string, Record<string, string>> = { ...prev };
        for (const r of results) {
          const lc = normalizeLanguageCode(r.languageCode);
          if (!lc || !r.translatedText?.trim()) continue;
          next[lc] = { ...(next[lc] || {}), [r.key]: r.translatedText.trim() };
          fetchedSourceLangsRef.current.add(lc);
        }
        return next;
      });
      const fallbackSavedMsg = saveAsApproved
        ? mt(
            'ai_agent_saved_all_approved',
            'همه {{count}} ترجمه با موفقیت به‌صورت یک‌جا ذخیره شدند (تأییدشده).',
            'All {{count}} translation(s) saved successfully (Approved).',
            { count: results.length }
          )
        : mt(
            'ai_agent_saved_all_pending',
            'همه {{count}} ترجمه با موفقیت به‌صورت یک‌جا ذخیره شدند (در انتظار تأیید).',
            'All {{count}} translation(s) saved successfully (Pending Approval).',
            { count: results.length }
          );
      const rawServerMsg = resp && typeof resp === 'object' ? resp.message : '';
      const serverMsgUsable =
        rawServerMsg &&
        (normalizedActiveLang === 'fa' || !/[\u0600-\u06FF]/.test(rawServerMsg));
      successMessage(serverMsgUsable ? rawServerMsg : fallbackSavedMsg);
    } catch (err: any) {
      errorMessage(
        err?.message ||
          mt(
            'ai_agent_err_save_all',
            'خطا در ذخیره یک‌جای ترجمه‌ها.',
            'Failed to save translations in bulk.'
          )
      );
    } finally {
      setSavingAll(false);
    }
  };

  const agentBody = (
    <Stack spacing={2.25}>
      {/* Active Account Bar */}
      <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <KeyRoundedIcon color="primary" fontSize="small" />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {mt(
                'ai_agent_direct_connection_label',
                'اتصال مستقیم (آنلاین یا آفلاین Ollama / Unsloth):',
                'Direct Connection (Online or Offline Ollama / Unsloth):'
              )}
            </Typography>
            {ollamaInfo?.available && (
              <Chip
                size="small"
                color="success"
                variant="outlined"
                label={mt(
                  'sb_trans_ollama_online',
                  'Ollama آفلاین آماده است ({{count}} مدل)',
                  'Offline Ollama Ready ({{count}} models)',
                  { count: ollamaInfo.models.length }
                )}
                onClick={() => {
                  const existingOllama = profiles.find((p) => p.providerType === 'ollama');
                  if (existingOllama) {
                    setSelectedProfileId(existingOllama.id);
                  } else {
                    handleApplyPreset('ollama');
                    setShowAccountPanel(true);
                  }
                }}
              />
            )}
            {unslothInfo?.available && (
              <Chip
                size="small"
                color="success"
                variant="outlined"
                label={mt(
                  'sb_trans_unsloth_online',
                  'Unsloth آماده است ({{count}} مدل)',
                  'Unsloth Ready ({{count}} models)',
                  { count: unslothInfo.models.length }
                )}
                onClick={() => {
                  const existingUnsloth = profiles.find((p) => p.providerType === 'unsloth');
                  if (existingUnsloth) {
                    setSelectedProfileId(existingUnsloth.id);
                  } else {
                    handleApplyPreset('unsloth');
                    setShowAccountPanel(true);
                  }
                }}
              />
            )}
            {profiles.length > 0 ? (
              <Box sx={{ minWidth: 230 }}>
                <SayyehBanSelect
                  size="small"
                  fullWidth={false}
                  searchable
                  languageCode={normalizedActiveLang}
                  options={profiles}
                  value={selectedProfileId}
                  onChange={(val) => setSelectedProfileId(String(val || ''))}
                  getOptionValue={(p) => p.id}
                  getOptionLabel={(p) =>
                    `${AI_PROVIDER_PRESETS[p.providerType]?.shortLabel || p.providerType} — ${p.modelName}${p.accountLabel ? ` (${p.accountLabel})` : ''}`
                  }
                  getOptionSearchText={(p) =>
                    `${p.providerType} ${AI_PROVIDER_PRESETS[p.providerType]?.label || ''} ${p.modelName} ${p.accountLabel || ''}`
                  }
                />
              </Box>
            ) : (
              <Chip
                size="small"
                color="warning"
                label={mt(
                  'ai_agent_no_account_connected',
                  'هنوز اکانتی متصل نشده است',
                  'No account connected yet'
                )}
              />
            )}
          </Stack>

          <Stack direction="row" spacing={1}>
            {activeProfile && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<ScienceRoundedIcon />}
                onClick={() => handleTestProfile(activeProfile)}
                disabled={testingConn}
              >
                {mt('ai_provider_test', 'تست اتصال', 'Test Connection')}
              </Button>
            )}
            <Button
              size="small"
              variant={showAccountPanel ? 'contained' : 'outlined'}
              startIcon={profiles.length === 0 ? <AddRoundedIcon /> : <SettingsRoundedIcon />}
              onClick={() => setShowAccountPanel((s) => !s)}
            >
              {showAccountPanel
                ? mt('ai_agent_close_account_settings', 'بستن تنظیمات اکانت', 'Close Account Settings')
                : mt('ai_agent_manage_add_account', 'مدیریت / افزودن اکانت', 'Manage / Add Account')}
            </Button>
          </Stack>
        </Stack>

        <Collapse in={showAccountPanel}>
          <Divider sx={{ my: 1.75 }} />
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
              {PROVIDER_ORDER.map((pt) => (
                <Chip
                  key={pt}
                  clickable
                  color={editingProfile.providerType === pt ? 'primary' : 'default'}
                  label={
                    pt === 'ollama'
                      ? mt('ai_agent_provider_ollama', 'Ollama (آفلاین / محلی)', 'Ollama (Offline / Local)')
                      : pt === 'unsloth'
                        ? mt('ai_agent_provider_unsloth', 'Unsloth Studio (آفلاین / آنلاین)', 'Unsloth Studio (Offline / Online)')
                        : AI_PROVIDER_PRESETS[pt].label
                  }
                  onClick={() => handleApplyPreset(pt)}
                />
              ))}
            </Stack>

            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  size="small"
                  fullWidth
                  label={mt(
                    'ai_provider_account',
                    'برچسب حساب / ایمیل (اختیاری)',
                    'Account Label / Email (optional)'
                  )}
                  value={editingProfile.accountLabel || ''}
                  onChange={(e) => setEditingProfile((f) => ({ ...f, accountLabel: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  size="small"
                  fullWidth
                  label={mt(
                    'ai_agent_model_field',
                    'مدل (مثلاً gemini-3-flash-preview, grok-3-mini)',
                    'Model (e.g., gemini-3-flash-preview, grok-3-mini)'
                  )}
                  value={editingProfile.modelName}
                  onChange={(e) => setEditingProfile((f) => ({ ...f, modelName: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  size="small"
                  fullWidth
                  type="password"
                  disabled={editingProfile.providerType === 'ollama'}
                  label={
                    editingProfile.providerType === 'ollama'
                      ? mt(
                          'ai_agent_ollama_key_hint',
                          'کلید API (برای Ollama نیازی نیست)',
                          'API Key (Not required for Ollama)'
                        )
                      : editingProfile.providerType === 'unsloth'
                        ? mt(
                            'ai_agent_unsloth_key_hint',
                            'توکن Unsloth (اختیاری - در حالت بدون احراز هویت خالی بگذارید)',
                            'Unsloth Token (optional - leave blank if local Studio has no token)'
                          )
                        : `API Key / Token (${AI_PROVIDER_PRESETS[editingProfile.providerType].keyHint})`
                  }
                  value={editingProfile.apiKey}
                  onChange={(e) => setEditingProfile((f) => ({ ...f, apiKey: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="Base URL"
                  value={editingProfile.baseUrl}
                  onChange={(e) => setEditingProfile((f) => ({ ...f, baseUrl: e.target.value }))}
                />
              </Grid>
            </Grid>

            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                {mt('ai_agent_suggested_models', 'مدل‌های پیشنهادی:', 'Suggested Models:')}
              </Typography>
              {Array.from(
                new Set([
                  ...(editingProfile.providerType === 'ollama' && ollamaInfo?.models?.length
                    ? ollamaInfo.models
                    : []),
                  ...(editingProfile.providerType === 'unsloth' && unslothInfo?.models?.length
                    ? unslothInfo.models
                    : []),
                  ...(AI_PROVIDER_PRESETS[editingProfile.providerType]?.suggestedModels || []),
                ])
              ).map((m) => (
                <Chip
                  key={m}
                  size="small"
                  clickable
                  variant={editingProfile.modelName === m ? 'filled' : 'outlined'}
                  color={editingProfile.modelName === m ? 'secondary' : 'default'}
                  label={m}
                  onClick={() => setEditingProfile((f) => ({ ...f, modelName: m }))}
                />
              ))}
              {editingProfile.providerType === 'ollama' && (
                <Button
                  size="small"
                  variant="text"
                  disabled={checkingOllama}
                  onClick={() => probeOllama(editingProfile.baseUrl)}
                >
                  {checkingOllama
                    ? mt('ai_agent_checking_ollama', 'در حال بررسی Ollama...', 'Checking Ollama...')
                    : mt('ai_agent_scan_ollama_models', 'اسکن مدل‌های Ollama', 'Scan Ollama Models')}
                </Button>
              )}
              {editingProfile.providerType === 'unsloth' && (
                <Button
                  size="small"
                  variant="text"
                  disabled={checkingUnsloth}
                  onClick={() => probeUnsloth(editingProfile.baseUrl, editingProfile.apiKey)}
                >
                  {checkingUnsloth
                    ? mt('ai_agent_checking_unsloth', 'در حال بررسی Unsloth...', 'Checking Unsloth...')
                    : mt('ai_agent_scan_unsloth_models', 'اسکن مدل‌های Unsloth', 'Scan Unsloth Models')}
                </Button>
              )}
            </Stack>

            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
              <Button
                size="small"
                variant="contained"
                startIcon={<SaveRoundedIcon />}
                onClick={handleSaveProfile}
              >
                {mt('ai_agent_save_account_browser', 'ذخیره اکانت در مرورگر', 'Save Account in Browser')}
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<ScienceRoundedIcon />}
                onClick={() => handleTestProfile(editingProfile)}
                disabled={
                  testingConn ||
                  (AI_PROVIDER_PRESETS[editingProfile.providerType]?.requiresApiKey !== false &&
                    !editingProfile.apiKey.trim())
                }
              >
                {mt('ai_agent_direct_test_btn', 'تست مستقیم', 'Direct Test')}
              </Button>
              {profiles.map((p) => (
                <Chip
                  key={p.id}
                  size="small"
                  variant={p.id === selectedProfileId ? 'filled' : 'outlined'}
                  color={p.id === selectedProfileId ? 'primary' : 'default'}
                  label={`${AI_PROVIDER_PRESETS[p.providerType]?.shortLabel || p.providerType}: ${p.accountLabel || p.modelName}`}
                  onClick={() => {
                    setSelectedProfileId(p.id);
                    setEditingProfile(p);
                  }}
                  onDelete={() => handleDeleteProfile(p.id)}
                  deleteIcon={<DeleteOutlineRoundedIcon />}
                />
              ))}
            </Stack>
          </Stack>
        </Collapse>
      </Paper>

      {/* Source Language (Default = Current Active Language) & Target Languages */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <TranslationLanguageSelect
            size="small"
            languages={resolvedLanguages}
            localizedLanguages={localizedLanguages}
            extraLocalizedLanguages={extraLocalizedLanguages}
            iranFlagSrc={iranFlagSrc}
            languageCode={normalizedActiveLang}
            label={mt(
              'ai_agent_source_lang_label',
              'زبان مبدأ پیش‌فرض (زبان فعلی)',
              'Default Source Language (Current)'
            )}
            showFilterToggle={false}
            showAllLanguages
            required
            value={sourceLang}
            onChange={(code) => {
              const next = normalizeLanguageCode(code || normalizedActiveLang);
              setSourceLang(next);
              setSourceOverridden(true);
              setTargetLangs((prev) => prev.filter((c) => c !== next));
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={1}>
            <FormControl size="small" fullWidth>
              <InputLabel>
                {mt(
                  'ai_agent_target_langs_label',
                  'زبان‌های مقصد (کدهای زبان موجود)',
                  'Target Languages (Available Codes)'
                )}
              </InputLabel>
              <Select
                multiple
                input={
                  <OutlinedInput
                    label={mt(
                      'ai_agent_target_langs_label',
                      'زبان‌های مقصد (کدهای زبان موجود)',
                      'Target Languages (Available Codes)'
                    )}
                  />
                }
                value={targetLangs}
                onChange={(e) =>
                  setTargetLangs(
                    typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value
                  )
                }
                MenuProps={{ slotProps: { paper: { sx: { maxHeight: 360 } } } }}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.slice(0, 12).map((code) => (
                      <Chip
                        key={code}
                        size="small"
                        icon={<LanguageFlag languageCode={code} iranFlagSrc={iranFlagSrc} width={16} height={12} />}
                        label={code}
                      />
                    ))}
                    {selected.length > 12 && (
                      <Chip size="small" label={`+${selected.length - 12}`} color="primary" />
                    )}
                  </Box>
                )}
              >
                <Box sx={{ px: 2, py: 1, position: 'sticky', top: 0, bgcolor: 'background.paper', zIndex: 1 }}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder={mt(
                      'sb_trans_search_placeholder',
                      'جستجوی کد یا نام زبان...',
                      'Search language code or name...'
                    )}
                    value={langSearch}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    onChange={(e) => setLangSearch(e.target.value)}
                  />
                </Box>
                {filteredTargetLanguages.map((opt) => (
                  <MenuItem key={opt.code} value={opt.code}>
                    <Checkbox checked={targetLangs.includes(opt.code)} />
                    <LanguageFlag
                      languageCode={opt.code}
                      regionCode={opt.regionCode}
                      iranFlagSrc={iranFlagSrc}
                      width={20}
                      height={15}
                      style={{ marginInlineEnd: 8 }}
                    />
                    <ListItemText
                      primary={`${opt.code} — ${opt.nativeName}${opt.localizedName && opt.localizedName !== opt.nativeName ? ` (${opt.localizedName})` : ''}`}
                    />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  setTargetLangs(
                    TOP_TARGET_LANGS.filter(
                      (c) =>
                        c !== sourceLang &&
                        resolvedLanguages.some((l) => l.languageCode === c)
                    )
                  )
                }
              >
                {mt('ai_agent_top10_langs', '۱۰ زبان پرتکرار', 'Top 10 Languages')}
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  setTargetLangs(
                    resolvedLanguages
                      .map((l) => l.languageCode)
                      .filter((c) => c !== sourceLang)
                  )
                }
              >
                {mt(
                  'ai_agent_all_available_langs',
                  'همه زبان‌های موجود ({{count}})',
                  'All Available Languages ({{count}})',
                  { count: Math.max(0, resolvedLanguages.length - 1) }
                )}
              </Button>
              <Button size="small" color="inherit" onClick={() => setTargetLangs([])}>
                {mt('sb_trans_clear_selection', 'پاک کردن انتخاب', 'Clear Selection')}
              </Button>
            </Stack>
          </Stack>
        </Grid>
      </Grid>

      {/* Item Selection (Single / Multi) or Free Text */}
      <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 1.5 }}>
          <Tabs value={inputMode} onChange={(_e, v) => setInputMode(v)}>
            <Tab
              label={`${mt('ai_agent_tab_items', 'انتخاب از آیتم‌های صفحه', 'Select Items')} (${effectiveItems.length})`}
              disabled={effectiveItems.length === 0}
            />
            <Tab label={mt('ai_agent_tab_manual', 'متن آزاد (تکی یا چندخطی key=text)', 'Free Text (key=text)')} />
          </Tabs>

          {gatewayUrl && items.length === 0 && (
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<CloudDownloadRoundedIcon />}
                disabled={loadingRemoteItems}
                onClick={() => loadRemoteServiceKeys(true)}
              >
                {mt('ai_agent_load_missing', 'بارگذاری کلیدهای گمشده سرویس', 'Load Missing Service Keys')}
              </Button>
              <Button
                size="small"
                variant="text"
                disabled={loadingRemoteItems}
                onClick={() => loadRemoteServiceKeys(false)}
              >
                {mt('ai_agent_load_all', 'بارگذاری همه کلیدها', 'Load All Keys')}
              </Button>
            </Stack>
          )}
        </Stack>

        {inputMode === 0 && effectiveItems.length > 0 ? (
          <Stack spacing={1.25}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
            >
              <TextField
                size="small"
                placeholder={mt(
                  'ai_agent_search_items_placeholder',
                  'جستجو در کلیدها یا متن مبدأ...',
                  'Search keys or source text...'
                )}
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                sx={{ minWidth: 260 }}
              />
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => setSelectedKeys(filteredItems.map((i) => i.key))}
                >
                  {`${mt('ai_agent_select_all_items', 'انتخاب همه', 'Select All')} (${filteredItems.length})`}
                </Button>
                <Button size="small" color="inherit" onClick={() => setSelectedKeys([])}>
                  {`${mt('ai_agent_clear_selected_items', 'لغو انتخاب', 'Deselect All')} (${selectedKeys.length})`}
                </Button>
              </Stack>
            </Stack>

            <TableContainer sx={{ maxHeight: 220, border: (th) => `1px solid ${th.palette.divider}`, borderRadius: 1.5 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={
                          filteredItems.length > 0 &&
                          filteredItems.every((it) => selectedKeys.includes(it.key))
                        }
                        indeterminate={
                          selectedKeys.length > 0 &&
                          !filteredItems.every((it) => selectedKeys.includes(it.key))
                        }
                        onChange={(e) =>
                          setSelectedKeys(e.target.checked ? filteredItems.map((i) => i.key) : [])
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {mt('ai_agent_col_key_title', 'کلید / عنوان', 'Key / Title')}
                    </TableCell>
                    <TableCell>
                      {mt(
                        'ai_agent_col_default_text',
                        'متن پیش‌فرض ({{lang}})',
                        'Default Text ({{lang}})',
                        { lang: sourceLang }
                      )}
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredItems.map((it) => {
                    const checked = selectedKeys.includes(it.key);
                    const previewText = resolveItemSourceText(it, sourceLang);
                    return (
                      <TableRow
                        key={it.key}
                        hover
                        selected={checked}
                        sx={{ cursor: 'pointer' }}
                        onClick={() =>
                          setSelectedKeys((prev) =>
                            checked ? prev.filter((k) => k !== it.key) : [...prev, it.key]
                          )
                        }
                      >
                        <TableCell padding="checkbox">
                          <Checkbox checked={checked} />
                        </TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                          {it.key}
                        </TableCell>
                        <TableCell>{previewText}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        ) : (
          <TextField
            fullWidth
            multiline
            minRows={3}
            label={mt(
              'ai_agent_manual_text_label',
              'متن مبدأ ({{lang}}) — تک‌خط یا چند خط به شکل key=متن (بدون پرامت هم خودکار تشخیص می‌دهد)',
              'Source Text ({{lang}}) — single line or multi-line key=text (auto-detected even without prompt)',
              { lang: sourceLang }
            )}
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
          />
        )}
      </Paper>

      {/* Optional Custom Prompt */}
      <Stack spacing={0.75}>
        <TextField
          size="small"
          fullWidth
          multiline
          minRows={2}
          label={mt(
            'sb_trans_batch_custom_prompt',
            'پرامت دلخواه هوش مصنوعی (اختیاری)',
            'Custom AI Prompt (Optional)'
          )}
          placeholder={mt(
            'ai_agent_custom_prompt_placeholder',
            'اگر خالی بگذارید، Agent به‌صورت خودکار متن زبان مبدأ را با حفظ {{پارامترها}} ترجمه می‌کند؛ یا مثلاً بنویسید: این یک نام خاص است و فقط معادل آوایی آن را بنویس (کوروش ← Kouroush و نه Cyrus)',
            'Leave empty to auto-translate the source text while preserving {{placeholders}}; or specify instructions such as: This is a proper noun, transliterate phonetically (e.g. Kouroush instead of Cyrus).'
          )}
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
        />
        <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
          <Chip
            size="small"
            variant="outlined"
            color="info"
            clickable
            label={mt(
              'sb_trans_proper_noun_chip',
              'حالت معادل‌نویسی نام‌های خاص (بدون ترجمه اسم)',
              'Proper noun transliteration mode (no semantic translation)'
            )}
            onClick={() =>
              setCustomPrompt(
                'Proper names / nouns rule: DO NOT translate the semantic meaning of personal, historical, or proper names. Only write their phonetic transliteration in the target language script (for example, write "Kouroush" instead of "Cyrus").'
              )
            }
          />
          {customPrompt && (
            <Chip
              size="small"
              variant="outlined"
              clickable
              label={mt('sb_trans_clear_prompt', 'پاک کردن پرامت', 'Clear Prompt')}
              onClick={() => setCustomPrompt('')}
            />
          )}
        </Stack>
      </Stack>

      {/* Save Governance Options (Pending Review & Cross-Service Shared Distribution) */}
      <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <FormControlLabel
          control={
            <Switch
              size="small"
              checked={applyToAllSharedServices}
              onChange={(e) => setApplyToAllSharedServices(e.target.checked)}
            />
          }
          label={mt(
            'ai_agent_share_all',
            'اعمال مشترک در همه سرویس‌ها (sayyehbantools + سرویس فعلی)',
            'Share across all services (sayyehbantools + current service)'
          )}
        />
        <FormControlLabel
          control={
            <Switch
              size="small"
              color="success"
              checked={saveAsApproved}
              onChange={(e) => setSaveAsApproved(e.target.checked)}
            />
          }
          label={
            saveAsApproved
              ? mt('ai_agent_save_approved', 'ذخیره به عنوان تأییدشده (محافظت‌شده از حذف)', 'Save as Approved (delete-protected)')
              : mt('ai_agent_save_pending', 'ذخیره در حالت در انتظار تأیید (برای بررسی قبل از قفل حذف)', 'Save as Pending Approval (review first)')
          }
        />
      </Stack>

      {/* Translate Action */}
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Button
          variant="contained"
          size="large"
          startIcon={<PlayArrowRoundedIcon />}
          onClick={handleTranslate}
          disabled={translating}
        >
          {translating
            ? mt('ai_agent_translating_btn', 'در حال ترجمه مستقیم...', 'Translating directly...')
            : mt('ai_agent_start_translate_btn', 'شروع ترجمه هوشمند', 'Start Smart Translation')}
        </Button>

        <Button
          variant="outlined"
          color="secondary"
          size="large"
          startIcon={<EditNoteRoundedIcon />}
          onClick={handlePrepareManualRows}
          disabled={translating}
        >
          {mt('ai_agent_manual_btn', 'آماده‌سازی جدول ترجمه دستی (بدون نیاز به AI)', 'Prepare Manual Grid (No AI)')}
        </Button>

        {results.length > 0 && (
          <Button
            variant="contained"
            color="success"
            size="large"
            startIcon={<SaveRoundedIcon />}
            onClick={handleSaveAllAtOnce}
            disabled={savingAll}
          >
            {savingAll
              ? mt('ai_agent_saving_all_btn', 'در حال ذخیره یک‌جا...', 'Saving all...')
              : `${mt('ai_agent_save_all_by_lang', 'ذخیره یک‌جا برحسب کدهای زبان', 'Save All by Language')} (${results.length})`}
          </Button>
        )}
      </Stack>

      {translating && <LinearProgress variant="determinate" value={progressPct} />}

      {warnings.length > 0 && (
        <Alert severity="warning" icon={<WarningAmberRoundedIcon />}>
          {warnings.slice(0, 5).map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </Alert>
      )}

      {results.length > 0 && (
        <Stack spacing={1.25}>
          <TextField
            size="small"
            fullWidth
            value={resultsSearch}
            onChange={(e) => {
              setResultsSearch(e.target.value);
              setResultsPage(0);
            }}
            placeholder={mt(
              'ai_agent_results_search',
              'جستجو در نتایج ترجمه (کد زبان، کلید یا متن ترجمه)...',
              'Search translation results (language code, key, text)...'
            )}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 340 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>{mt('ai_agent_col_key', 'کلید', 'Key')}</TableCell>
                  <TableCell>{mt('ai_agent_col_language', 'زبان', 'Language')}</TableCell>
                  <TableCell>
                    {mt(
                      'ai_agent_col_source_text',
                      'متن مبدأ ({{lang}})',
                      'Source Text ({{lang}})',
                      { lang: sourceLang }
                    )}
                  </TableCell>
                  <TableCell>
                    {mt(
                      'ai_agent_col_translated_editable',
                      'ترجمه تولیدشده (قابل ویرایش)',
                      'Generated Translation (Editable)'
                    )}
                  </TableCell>
                  <TableCell align="center">
                    {mt('missing_col_params', 'پارامترها', 'Parameters')}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pagedResults.map((row, idx) => (
                  <TableRow key={`${row.key}_${row.languageCode}_${resultsPage * resultsPageSize + idx}`}>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{row.key}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        icon={
                          <LanguageFlag
                            languageCode={row.languageCode}
                            iranFlagSrc={iranFlagSrc}
                            width={16}
                            height={12}
                          />
                        }
                        label={row.languageCode}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 200 }}>{row.sourceText}</TableCell>
                    <TableCell sx={{ minWidth: 240 }}>
                      <TextField
                        size="small"
                        fullWidth
                        value={row.translatedText}
                        onChange={(e) =>
                          handleEditResultText(row.key, row.languageCode, e.target.value)
                        }
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        icon={row.placeholderValid ? <CheckCircleRoundedIcon /> : <WarningAmberRoundedIcon />}
                        color={row.placeholderValid ? 'success' : 'error'}
                        label={
                          row.placeholderValid
                            ? mt('ai_agent_param_valid', 'سالم', 'Valid')
                            : mt('ai_agent_param_missing', 'ناقص', 'Missing')
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <SayyehBanPagination
            totalCount={filteredResults.length}
            page={resultsPage}
            zeroBased
            pageSize={resultsPageSize}
            pageSizeOptions={[10, 25, 50, 100]}
            onPageChange={(p) => setResultsPage(p)}
            onPageSizeChange={(sz) => {
              setResultsPageSize(sz);
              setResultsPage(0);
            }}
            languageCode={normalizedActiveLang}
          />
        </Stack>
      )}
    </Stack>
  );

  if (variant === 'inline') {
    return (
      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
          <AutoAwesomeRoundedIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {resolvedTitle}
          </Typography>
        </Stack>
        {agentBody}
      </Paper>
    );
  }

  return (
    <>
      {variant === 'floating' && (
        <Tooltip title={resolvedFabLabel}>
          <Fab
            color="primary"
            variant="extended"
            onClick={() => setOpen(true)}
            sx={{
              position: 'fixed',
              bottom: fabBottom,
              insetInlineEnd: 24,
              zIndex: (th) => th.zIndex.modal - 10,
              boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
              gap: 1,
            }}
          >
            <AutoAwesomeRoundedIcon />
            <span>{resolvedFabLabel}</span>
          </Fab>
        </Tooltip>
      )}

      <Dialog open={isOpen} onClose={() => setOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <AutoAwesomeRoundedIcon color="primary" />
              <span>{resolvedTitle}</span>
            </Stack>
            <IconButton size="small" onClick={() => setOpen(false)}>
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>{agentBody}</DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={() => setOpen(false)}>
            {mt('sb_common_close', 'بستن', 'Close')}
          </Button>
          {results.length > 0 && (
            <Button
              variant="contained"
              color="success"
              startIcon={<SaveRoundedIcon />}
              onClick={handleSaveAllAtOnce}
              disabled={savingAll}
            >
              {`${mt('ai_agent_save_all_btn', 'ذخیره یک‌جا', 'Save All')} (${results.length})`}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AiTranslationAgent;
