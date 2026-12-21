import React, { useEffect, useMemo, useState } from 'react';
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
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Paper,
  Select,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import {
  AI_PROVIDER_PRESETS,
  AiAgentProfile,
  OllamaDetectionResult,
  UnslothDetectionResult,
  createAiProfile,
  detectLocalOllama,
  detectLocalUnsloth,
  loadAiProfiles,
  translateItemsDirect,
} from '../ai/aiTranslationClient';
import {
  buildTranslationLanguageOptions,
  normalizeLanguageSearchText,
} from '../languages/translationLanguageOptions';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { getLanguageDirection } from '../languages/supportedLanguages';
import { errorMessage, successMessage, warningMessage } from '../utilities/messages';
import { packageDiagnosticsBridge } from '../diagnostics/originClassifier';
import { SayyehBanRichEditor, type SayyehBanRichEditorProps } from './SayyehBanRichEditor';
import { LanguageRecord } from './useLanguages';
import { LanguageFlag } from './LanguageFlag';
import { useMuiTranslator } from './muiI18n';
import { SayyehBanPagination } from './SayyehBanPagination';
import { TranslationLanguageSelect } from './TranslationLanguageSelect';

export interface TranslationExtraField {
  name: string;
  label: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
}

export interface SharedEntityTranslationsDialogProps {
  open: boolean;
  titleLabel?: string;
  languages: readonly LanguageRecord[];
  /** Optional localized language names (from LanguagesCodeGetAll) for searching in active UI language. */
  localizedLanguages?: readonly LanguageRecord[];
  /** Additional localized lists (e.g. English/Persian names) indexed for cross-language search. */
  extraLocalizedLanguages?: readonly LanguageRecord[];
  iranFlagSrc?: string;
  translations?: any[];
  isFetching?: boolean;
  saving?: boolean;
  requireTitle?: boolean;
  titleMaxLength?: number;
  descriptionMaxLength?: number;
  sourceContent?: Record<string, any>;
  activeLanguage?: string;
  extraFields?: TranslationExtraField[];
  /**
   * Controlled Boolean for language dropdown:
   * - true: show all languages
   * - false: show only untranslated languages for this record
   */
  showAllLanguages?: boolean;
  /** Initial Boolean state when uncontrolled (defaults to false = untranslated only). */
  defaultShowAllLanguages?: boolean;
  onShowAllLanguagesChange?: (showAll: boolean) => void;
  /** Optional async remote search callback. */
  onSearchLanguages?: (query: string) => Promise<readonly LanguageRecord[]>;
  onSaveTranslation: (payload: Record<string, any>) => Promise<any>;
  onDeleteTranslation?: (translationId: number | string) => Promise<void> | void;
  /** Whether approved translations with content can be deleted directly (defaults to true for backward compatibility). */
  allowDeleteApproved?: boolean;
  onClose: () => void;
  /** Optional API Gateway URL for backend Ollama fallback in batch auto-translation */
  gatewayUrl?: string;
  languagePrefix?: string;
  token?: string | null;
  /** Render description field as rich text editor with image upload & gallery support */
  descriptionRichEditor?: boolean;
  onUploadDescriptionImage?: SayyehBanRichEditorProps['onUploadImage'];
  onFetchDescriptionMediaLibrary?: SayyehBanRichEditorProps['onFetchMediaLibrary'];
  onDeleteDescriptionMediaItem?: SayyehBanRichEditorProps['onDeleteMediaItem'];
}

const TOP_BATCH_LANGS = ['fa', 'en', 'ar', 'tr', 'de', 'fr', 'es', 'ru', 'zh', 'ja'];

function hasTranslationItemContent(
  item: any,
  extraFields: TranslationExtraField[]
): boolean {
  if (!item) return false;
  if (String(item?.title || '').trim()) return true;
  if (String(item?.description || '').trim()) return true;
  return extraFields.some((f) => Boolean(String(item?.[f.name] || '').trim()));
}

function stripHtmlForPreview(raw?: string | null): string {
  if (!raw) return '';
  const str = String(raw);
  if (!/<[a-z][\s\S]*>/i.test(str)) return str;
  return str
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6])\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveUiApiMessage(
  rawMsg: unknown,
  currentUiLang: string,
  localizedFallback: string
): string {
  const text = typeof rawMsg === 'string' ? rawMsg.trim() : '';
  if (!text) return localizedFallback;
  if (currentUiLang !== 'fa' && /[\u0600-\u06FF]/.test(text)) {
    return localizedFallback;
  }
  return text;
}

export const SharedEntityTranslationsDialog: React.FC<SharedEntityTranslationsDialogProps> = ({
  open,
  titleLabel,
  languages,
  localizedLanguages = [],
  extraLocalizedLanguages = [],
  iranFlagSrc,
  translations = [],
  isFetching = false,
  saving = false,
  requireTitle = true,
  titleMaxLength = 200,
  descriptionMaxLength = 500,
  sourceContent,
  activeLanguage: _activeLanguage,
  extraFields = [],
  showAllLanguages,
  defaultShowAllLanguages = false,
  onShowAllLanguagesChange,
  onSearchLanguages,
  onSaveTranslation,
  onDeleteTranslation,
  allowDeleteApproved = true,
  onClose,
  gatewayUrl,
  languagePrefix,
  token,
  descriptionRichEditor = false,
  onUploadDescriptionImage,
  onFetchDescriptionMediaLibrary,
  onDeleteDescriptionMediaItem,
}) => {
  const { t, i18n } = useTranslation();
  const currentUiLang = normalizeLanguageCode(i18n.language);
  const { mt } = useMuiTranslator(currentUiLang, 'rtl');
  const [selectedLang, setSelectedLang] = useState<string | null>(null);
  const isControlledShowAll = typeof showAllLanguages === 'boolean';
  const [internalShowAll, setInternalShowAll] = useState<boolean>(defaultShowAllLanguages);

  // Batch AI / Ollama translation state
  const [batchOpen, setBatchOpen] = useState(false);
  const [savedProfiles, setSavedProfiles] = useState<AiAgentProfile[]>(() => loadAiProfiles());
  const [ollamaInfo, setOllamaInfo] = useState<OllamaDetectionResult | null>(null);
  const [unslothInfo, setUnslothInfo] = useState<UnslothDetectionResult | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [batchSourceLang, setBatchSourceLang] = useState<string>('');
  const [batchTargetLangs, setBatchTargetLangs] = useState<string[]>([]);
  const [batchLangSearch, setBatchLangSearch] = useState('');
  const [batchCustomPrompt, setBatchCustomPrompt] = useState('');
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [batchWarnings, setBatchWarnings] = useState<string[]>([]);
  const [allowRetranslate, setAllowRetranslate] = useState(false);
  const [batchAutoApprove, setBatchAutoApprove] = useState(true);
  const [singleTranslating, setSingleTranslating] = useState(false);

  // Existing registered translations search & pagination state
  const [existingSearch, setExistingSearch] = useState('');
  const [existingPage, setExistingPage] = useState(0);
  const [existingPageSize, setExistingPageSize] = useState(5);

  const effectiveShowAll = isControlledShowAll ? Boolean(showAllLanguages) : internalShowAll;

  useEffect(() => {
    if (!open) {
      setSelectedLang(null);
      setBatchOpen(false);
      setBatchTargetLangs([]);
      setBatchWarnings([]);
      setBatchProgress(0);
      setAllowRetranslate(false);
      setBatchAutoApprove(true);
      setSingleTranslating(false);
      setExistingSearch('');
      setExistingPage(0);
      if (!isControlledShowAll) {
        setInternalShowAll(defaultShowAllLanguages);
      }
      return;
    }

    const loaded = loadAiProfiles();
    setSavedProfiles(loaded);
    const defaultProf = loaded.find((p) => p.isDefault) || loaded[0];
    if (defaultProf) setSelectedProfileId(defaultProf.id);

    const resolvedGw =
      gatewayUrl ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('sb_gateway_base_url') || '' : '');

    detectLocalOllama({
      gatewayUrl: resolvedGw,
      languagePrefix,
      token,
      uiLanguage: currentUiLang,
      localize: mt,
    }).then((info) => {
      setOllamaInfo(info);
      if (info.available && info.models.length > 0) {
        setSelectedProfileId((cur) => cur || `ollama_auto_${info.models[0]}`);
      }
    });

    detectLocalUnsloth({
      gatewayUrl: resolvedGw,
      languagePrefix,
      token,
      uiLanguage: currentUiLang,
      localize: mt,
    }).then((info) => {
      setUnslothInfo(info);
    });
  }, [open, isControlledShowAll, defaultShowAllLanguages, gatewayUrl, languagePrefix, token]);

  const existingByCode = useMemo(() => {
    const map = new Map<string, any>();
    for (const item of translations || []) {
      const code = normalizeLanguageCode(item?.languageCode, '');
      if (code) map.set(code, item);
    }
    return map;
  }, [translations]);

  const translatedCodes = useMemo(
    () =>
      Array.from(
        new Set(
          (translations || [])
            .filter((item) => hasTranslationItemContent(item, extraFields))
            .map((item) => normalizeLanguageCode(item?.languageCode, ''))
            .filter(Boolean)
        )
      ),
    [translations, extraFields]
  );

  const unapprovedOrEmptyCodes = useMemo(
    () =>
      Array.from(
        new Set(
          (translations || [])
            .filter((item) => !item?.isApproved || !hasTranslationItemContent(item, extraFields))
            .map((item) => normalizeLanguageCode(item?.languageCode, ''))
            .filter(Boolean)
        )
      ),
    [translations, extraFields]
  );

  const translatedSet = useMemo(() => new Set(translatedCodes), [translatedCodes]);

  const { options: allLangMetaOptions } = useMemo(
    () =>
      buildTranslationLanguageOptions({
        languages,
        localizedLanguages,
        extraLocalizedLanguages,
        translatedLanguageCodes: [],
        showAllLanguages: true,
      }),
    [languages, localizedLanguages, extraLocalizedLanguages]
  );

  const langMetaMap = useMemo(() => {
    const map = new Map<string, (typeof allLangMetaOptions)[number]>();
    for (const opt of allLangMetaOptions) {
      map.set(opt.code, opt);
    }
    return map;
  }, [allLangMetaOptions]);

  const filteredExistingTranslations = useMemo(() => {
    const q = normalizeLanguageSearchText(existingSearch);
    const list = translations || [];
    if (!q) return list;
    return list.filter((item) => {
      const code = normalizeLanguageCode(item?.languageCode, '');
      const meta = langMetaMap.get(code);
      const extraText = extraFields.map((f) => String(item?.[f.name] || '')).join(' ');
      const haystack = normalizeLanguageSearchText(
        `${code} ${meta?.searchText || ''} ${item?.title || ''} ${item?.description || ''} ${extraText}`
      );
      return haystack.includes(q);
    });
  }, [translations, existingSearch, langMetaMap, extraFields]);

  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(filteredExistingTranslations.length / existingPageSize) - 1);
    if (existingPage > maxPage) {
      setExistingPage(maxPage);
    }
  }, [filteredExistingTranslations.length, existingPageSize, existingPage]);

  const pagedExistingTranslations = useMemo(
    () =>
      filteredExistingTranslations.slice(
        existingPage * existingPageSize,
        existingPage * existingPageSize + existingPageSize
      ),
    [filteredExistingTranslations, existingPage, existingPageSize]
  );

  const { options: untranslatedOptions, untranslatedCount } = useMemo(
    () =>
      buildTranslationLanguageOptions({
        languages,
        localizedLanguages,
        extraLocalizedLanguages,
        translatedLanguageCodes: translatedCodes,
        showAllLanguages: false,
      }),
    [languages, localizedLanguages, extraLocalizedLanguages, translatedCodes]
  );

  const activeLang = useMemo(() => {
    if (selectedLang !== null) return selectedLang;
    return effectiveShowAll ? currentUiLang : '';
  }, [selectedLang, effectiveShowAll, currentUiLang]);

  const existing = useMemo(
    () =>
      activeLang
        ? translations.find(
            (item) => normalizeLanguageCode(item.languageCode, '') === activeLang
          ) || null
        : null,
    [translations, activeLang]
  );

  const extraInitials = useMemo(() => {
    const out: Record<string, string> = {};
    for (const f of extraFields) {
      out[f.name] = existing?.[f.name] || '';
    }
    return out;
  }, [extraFields, existing]);

  const activeTargetDir: 'rtl' | 'ltr' = useMemo(() => {
    const code = normalizeLanguageCode(selectedLang ?? activeLang, '');
    if (code) {
      return langMetaMap.get(code)?.textDirection || getLanguageDirection(code);
    }
    return currentUiLang === 'fa' ? 'rtl' : 'ltr';
  }, [selectedLang, activeLang, langMetaMap, currentUiLang]);

  const formik = useFormik<Record<string, any>>({
    enableReinitialize: true,
    initialValues: {
      languageCode: activeLang,
      title: existing?.title || '',
      description: existing?.description || '',
      isApproved: existing?.isApproved ?? true,
      ...extraInitials,
    },
    validate: (values) => {
      const errors: Record<string, string> = {};
      const lang = String(values.languageCode ?? '').trim();
      const title = String(values.title ?? '').trim();
      const desc = String(values.description ?? '').trim();

      if (!lang) {
        errors.languageCode = t('validation_required', {
          defaultValue: mt('sb_validation_required', 'تکمیل این فیلد الزامی است.', 'This field is required.'),
        });
      } else if (!/^[a-zA-Z]{2}$/.test(lang)) {
        errors.languageCode = t('validation_language_code', {
          defaultValue: mt(
            'sb_validation_language_code',
            'کد زبان باید دقیقاً ۲ حرف انگلیسی باشد.',
            'Language code must be exactly 2 letters.'
          ),
        });
      }

      if (requireTitle && !title) {
        errors.title = t('validation_required', {
          defaultValue: mt('sb_validation_required', 'تکمیل این فیلد الزامی است.', 'This field is required.'),
        });
      } else if (titleMaxLength > 0 && title.length > titleMaxLength) {
        errors.title = t('validation_max_length', {
          max: titleMaxLength,
          defaultValue: mt(
            'sb_validation_max_length_param',
            `حداکثر طول مجاز ${titleMaxLength} کاراکتر است.`,
            `Maximum allowed length is ${titleMaxLength} characters.`,
            { max: titleMaxLength }
          ),
        });
      }

      if (descriptionMaxLength > 0 && desc.length > descriptionMaxLength) {
        errors.description = t('validation_max_length', {
          max: descriptionMaxLength,
          defaultValue: mt(
            'sb_validation_max_length_param',
            `حداکثر طول مجاز ${descriptionMaxLength} کاراکتر است.`,
            `Maximum allowed length is ${descriptionMaxLength} characters.`,
            { max: descriptionMaxLength }
          ),
        });
      }

      let hasAnyExtra = false;
      for (const f of extraFields) {
        const val = String(values[f.name] ?? '').trim();
        if (val) hasAnyExtra = true;
        if (f.maxLength && val.length > f.maxLength) {
          errors[f.name] = t('validation_max_length', {
            max: f.maxLength,
            defaultValue: `Maximum length is ${f.maxLength}.`,
          });
        }
      }

      if (!requireTitle && !title && !desc && !hasAnyExtra) {
        errors.title = t('validation_required', {
          defaultValue: mt('sb_validation_required', 'تکمیل این فیلد الزامی است.', 'This field is required.'),
        });
      }

      return errors;
    },
    onSubmit: async (values) => {
      const normalizedLang = normalizeLanguageCode(values.languageCode, '');
      if (!normalizedLang) {
        return;
      }
      try {
        const extraPayload: Record<string, any> = {};
        for (const f of extraFields) {
          extraPayload[f.name] = String(values[f.name] ?? '').replace(/[ \t\u00A0]+/g, ' ').trim() || null;
        }
        const cleanedTitleInput = String(values.title ?? '').replace(/[ \t\u00A0]+/g, ' ').trim() || null;
        const cleanedDescInput = String(values.description ?? '').replace(/[ \t\u00A0]+/g, ' ').trim() || null;
        const res = await onSaveTranslation({
          languageCode: normalizedLang,
          title: cleanedTitleInput,
          description: cleanedDescInput,
          isApproved: Boolean(values.isApproved),
          ...extraPayload,
        });
        if (res?.success === false) {
          errorMessage(
            resolveUiApiMessage(
              res.message,
              currentUiLang,
              t('common_error_network', {
                defaultValue: mt('sb_trans_save_error', 'خطا در ذخیره ترجمه.', 'Failed to save translation.'),
              })
            )
          );
          return;
        }
        const savedData = res?.data;
        formik.setFieldValue('title', savedData?.title ?? cleanedTitleInput ?? '', false);
        formik.setFieldValue('description', savedData?.description ?? cleanedDescInput ?? '', false);
        for (const f of extraFields) {
          formik.setFieldValue(f.name, savedData?.[f.name] ?? extraPayload[f.name] ?? '', false);
        }
        successMessage(
          resolveUiApiMessage(
            res?.message,
            currentUiLang,
            t('translations_save_success', {
              defaultValue: mt('sb_trans_save_success', 'ترجمه با موفقیت ذخیره شد.', 'Translation saved successfully.'),
            })
          )
        );
        if (!effectiveShowAll) {
          setSelectedLang(null);
        }
      } catch (err: any) {
        packageDiagnosticsBridge.reportError(
          'EntityTranslationsDialog.onSubmit',
          'TRANSLATIONS_SAVE_ERROR',
          err?.data?.message || err?.message || 'Failed to save translation',
          err
        );
        errorMessage(
          resolveUiApiMessage(
            err?.data?.message || (typeof err?.data === 'string' ? err.data : undefined),
            currentUiLang,
            t('common_error_network', {
              defaultValue: mt('sb_trans_save_error', 'خطا در ذخیره ترجمه.', 'Failed to save translation.'),
            })
          )
        );
      }
    },
  });

  // Available AI engines (saved browser profiles + discovered offline Ollama/Unsloth models)
  const availableBatchProfiles = useMemo<AiAgentProfile[]>(() => {
    const list: AiAgentProfile[] = [...savedProfiles];
    if (ollamaInfo?.available) {
      const models = ollamaInfo.models.length > 0 ? ollamaInfo.models : [AI_PROVIDER_PRESETS.ollama.defaultModel];
      for (const m of models) {
        const exists = list.some(
          (p) => p.providerType === 'ollama' && p.modelName.toLowerCase() === m.toLowerCase()
        );
        if (!exists) {
          list.push(
            createAiProfile('ollama', {
              id: `ollama_auto_${m}`,
              baseUrl: ollamaInfo.baseUrl,
              modelName: m,
              displayName: `Ollama (${m})`,
              accountLabel:
                ollamaInfo.via === 'backend'
                  ? mt('sb_trans_ollama_via_server', 'آفلاین (سرور)', 'Offline (Server)')
                  : mt('sb_trans_ollama_via_local', 'آفلاین (سیستم)', 'Offline (Local)'),
            })
          );
        }
      }
    }
    if (unslothInfo?.available) {
      const models = unslothInfo.models.length > 0 ? unslothInfo.models : [AI_PROVIDER_PRESETS.unsloth.defaultModel];
      for (const m of models) {
        const exists = list.some(
          (p) => p.providerType === 'unsloth' && p.modelName.toLowerCase() === m.toLowerCase()
        );
        if (!exists) {
          list.push(
            createAiProfile('unsloth', {
              id: `unsloth_auto_${m}`,
              baseUrl: unslothInfo.baseUrl,
              modelName: m,
              displayName: `Unsloth (${m})`,
              accountLabel:
                unslothInfo.via === 'backend'
                  ? mt('sb_trans_ollama_via_server', 'آفلاین (سرور)', 'Offline (Server)')
                  : mt('sb_trans_ollama_via_local', 'آفلاین (سیستم)', 'Offline (Local)'),
            })
          );
        }
      }
    }
    return list;
  }, [savedProfiles, ollamaInfo, unslothInfo]);

  // Source translation entries available for batch auto-translation
  const batchSourceEntries = useMemo(() => {
    const map = new Map<string, { code: string; title: string; description: string; extra: Record<string, string> }>();
    for (const item of translations || []) {
      const code = normalizeLanguageCode(item?.languageCode, '');
      if (!code) continue;
      const hasText =
        Boolean(String(item?.title || '').trim()) ||
        Boolean(String(item?.description || '').trim()) ||
        extraFields.some((f) => Boolean(String(item?.[f.name] || '').trim()));
      if (!hasText) continue;
      const extra: Record<string, string> = {};
      for (const f of extraFields) {
        extra[f.name] = String(item?.[f.name] || '').trim();
      }
      map.set(code, {
        code,
        title: String(item?.title || '').trim(),
        description: String(item?.description || '').trim(),
        extra,
      });
    }
    const formLang = normalizeLanguageCode(formik.values.languageCode, '');
    const formTitle = String(formik.values.title || '').trim();
    const formDesc = String(formik.values.description || '').trim();
    if (formLang && (formTitle || formDesc)) {
      const extra: Record<string, string> = {};
      for (const f of extraFields) {
        extra[f.name] = String(formik.values[f.name] || '').trim();
      }
      if (!map.has(formLang)) {
        map.set(formLang, { code: formLang, title: formTitle, description: formDesc, extra });
      }
    }
    if (sourceContent) {
      const srcCode = normalizeLanguageCode(sourceContent.languageCode || 'fa', 'fa');
      const srcTitle = String(sourceContent.title || '').trim();
      const srcDesc = String(sourceContent.description || '').trim();
      const srcExtra: Record<string, string> = {};
      let hasSrcExtra = false;
      for (const f of extraFields) {
        const v = String(sourceContent[f.name] || '').trim();
        srcExtra[f.name] = v;
        if (v) hasSrcExtra = true;
      }
      if ((srcTitle || srcDesc || hasSrcExtra) && !map.has(srcCode)) {
        map.set(srcCode, { code: srcCode, title: srcTitle, description: srcDesc, extra: srcExtra });
      }
    }
    return Array.from(map.values());
  }, [translations, extraFields, formik.values, sourceContent]);

  useEffect(() => {
    if (!batchSourceLang || !batchSourceEntries.some((s) => s.code === batchSourceLang)) {
      const preferred =
        batchSourceEntries.find((s) => s.code === currentUiLang) ||
        batchSourceEntries.find((s) => s.code === 'fa') ||
        batchSourceEntries.find((s) => s.code === 'en') ||
        batchSourceEntries[0];
      setBatchSourceLang(preferred?.code || '');
    }
  }, [batchSourceEntries, batchSourceLang, currentUiLang]);

  const filteredBatchTargets = useMemo(() => {
    const q = normalizeLanguageSearchText(batchLangSearch);
    const pool = allowRetranslate ? allLangMetaOptions : untranslatedOptions;
    const base = pool.filter((opt) => opt.code !== batchSourceLang);
    if (!q) return base;
    return base.filter((opt) => normalizeLanguageSearchText(opt.searchText).includes(q));
  }, [allowRetranslate, allLangMetaOptions, untranslatedOptions, batchLangSearch, batchSourceLang]);

  const handleBatchTranslate = async () => {
    const srcEntry = batchSourceEntries.find((s) => s.code === batchSourceLang);
    if (!srcEntry) {
      warningMessage(
        mt('sb_trans_err_select_source', 'ابتدا یک زبان ورودی دارای متن انتخاب کنید.', 'Please select a source language with text first.')
      );
      return;
    }
    const prof = availableBatchProfiles.find((p) => p.id === selectedProfileId) || availableBatchProfiles[0];
    if (!prof) {
      warningMessage(
        mt(
          'sb_trans_err_no_provider',
          'هیچ موتور هوش مصنوعی (آنلاین یا آفلاین Ollama) متصل نیست. از دکمه AI مترجم مستقیم یک سرویس را متصل کنید.',
          'No AI engine (online or offline Ollama) is connected. Connect a provider via the Direct AI Translator button.'
        )
      );
      return;
    }
    if (batchTargetLangs.length === 0) {
      warningMessage(
        mt('sb_trans_err_select_targets', 'حداقل یک زبان خروجی انتخاب کنید.', 'Please select at least one target language.')
      );
      return;
    }

    const inputItems: Array<{ key: string; text: string }> = [];
    if (srcEntry.title) inputItems.push({ key: 'title', text: srcEntry.title });
    if (srcEntry.description) inputItems.push({ key: 'description', text: srcEntry.description });
    for (const f of extraFields) {
      if (srcEntry.extra[f.name]) {
        inputItems.push({ key: f.name, text: srcEntry.extra[f.name] });
      }
    }
    if (inputItems.length === 0) {
      warningMessage(
        mt('sb_trans_err_empty_source', 'متن زبان مبدأ انتخاب‌شده خالی است.', 'The selected source language text is empty.')
      );
      return;
    }

    const resolvedGw =
      gatewayUrl ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('sb_gateway_base_url') || '' : '');

    setBatchRunning(true);
    setBatchProgress(5);
    setBatchWarnings([]);

    try {
      const out = await translateItemsDirect(prof, {
        sourceLanguage: srcEntry.code,
        targetLanguages: batchTargetLangs,
        items: inputItems,
        customPrompt: batchCustomPrompt,
        gatewayUrl: resolvedGw,
        languagePrefix,
        token,
        uiLanguage: currentUiLang,
        localize: mt,
        onProgress: ({ completedSteps, totalSteps }) => {
          setBatchProgress(Math.round((completedSteps / Math.max(1, totalSteps)) * 85));
        },
      });

      const byLang = new Map<string, Record<string, string>>();
      for (const entry of out.entries) {
        if (!byLang.has(entry.languageCode)) byLang.set(entry.languageCode, {});
        byLang.get(entry.languageCode)![entry.key] = entry.translatedText;
      }

      let savedCount = 0;
      const savedLangs = new Set<string>();
      const saveWarnings = [...out.warnings];
      const langEntries = Array.from(byLang.entries());
      for (let i = 0; i < langEntries.length; i++) {
        const [tgtLang, fields] = langEntries[i];
        const titleText = String(fields.title ?? '').trim();
        const descText = String(fields.description ?? '').trim();
        const extraPayload: Record<string, any> = {};
        let hasAnyExtraText = false;
        for (const f of extraFields) {
          const val = String(fields[f.name] ?? '').trim();
          if (val) hasAnyExtraText = true;
          extraPayload[f.name] = val || null;
        }
        if (requireTitle && !titleText) {
          saveWarnings.push(
            `[${tgtLang}]: ${mt('sb_trans_warn_missing_title', 'عنوان ترجمه از هوش مصنوعی دریافت نشد و ذخیره نشد.', 'AI did not return a title; entry was skipped.')}`
          );
          setBatchProgress(85 + Math.round(((i + 1) / Math.max(1, langEntries.length)) * 15));
          continue;
        }
        if (!titleText && !descText && !hasAnyExtraText) {
          saveWarnings.push(
            `[${tgtLang}]: ${mt('sb_trans_warn_empty_ai', 'متن ترجمه‌ای از هوش مصنوعی دریافت نشد.', 'No translated text was returned by AI.')}`
          );
          setBatchProgress(85 + Math.round(((i + 1) / Math.max(1, langEntries.length)) * 15));
          continue;
        }
        try {
          const res = await onSaveTranslation({
            languageCode: tgtLang,
            title: titleText || null,
            description: descText || null,
            isApproved: Boolean(batchAutoApprove),
            ...extraPayload,
          });
          if (res?.success === false) {
            saveWarnings.push(
              `[${tgtLang}]: ${resolveUiApiMessage(res.message, currentUiLang, mt('sb_trans_save_failed', 'ذخیره ناموفق', 'Save failed'))}`
            );
          } else {
            savedCount++;
            savedLangs.add(tgtLang);
          }
        } catch (err: any) {
          saveWarnings.push(
            `[${tgtLang}]: ${resolveUiApiMessage(err?.data?.message || err?.message, currentUiLang, mt('sb_trans_save_error_short', 'خطا در ذخیره', 'Save error'))}`
          );
        }
        setBatchProgress(85 + Math.round(((i + 1) / Math.max(1, langEntries.length)) * 15));
      }

      setBatchWarnings(saveWarnings);
      if (savedCount > 0) {
        successMessage(
          mt(
            'sb_trans_batch_saved_ok',
            `ترجمه و ذخیره برای ${savedCount} زبان با موفقیت انجام شد.`,
            `Translated and saved ${savedCount} language(s) successfully.`,
            { count: savedCount }
          )
        );
        setBatchTargetLangs((prev) => prev.filter((c) => !savedLangs.has(c)));
      } else {
        warningMessage(
          mt(
            'sb_trans_batch_none_saved',
            'هیچ ترجمه‌ای ذخیره نشد. جزئیات هشدارها را بررسی کنید.',
            'No translations were saved. Check the warning details.'
          )
        );
      }
    } catch (err: any) {
      errorMessage(
        resolveUiApiMessage(
          err?.message,
          currentUiLang,
          mt('sb_trans_batch_error', 'خطا در ترجمه هوشمند دسته‌ای.', 'Batch AI translation failed.')
        )
      );
    } finally {
      setBatchRunning(false);
    }
  };

  const handleSingleAiTranslate = async () => {
    const targetCode = normalizeLanguageCode(formik.values.languageCode, '');
    if (!targetCode) {
      warningMessage(
        mt('sb_trans_err_select_target', 'ابتدا یک زبان مقصد انتخاب کنید.', 'Please select a target language first.')
      );
      return;
    }
    const srcEntry =
      batchSourceEntries.find((s) => s.code === batchSourceLang && s.code !== targetCode) ||
      batchSourceEntries.find((s) => s.code !== targetCode);
    if (!srcEntry) {
      warningMessage(
        mt(
          'sb_trans_err_need_other_source',
          'برای ترجمه هوشمند، حداقل یک زبان دیگر باید دارای متن مبدأ باشد.',
          'At least one other language must have source text for AI translation.'
        )
      );
      return;
    }
    const prof = availableBatchProfiles.find((p) => p.id === selectedProfileId) || availableBatchProfiles[0];
    if (!prof) {
      warningMessage(
        mt(
          'sb_trans_err_no_provider_short',
          'هیچ موتور هوش مصنوعی (آنلاین یا آفلاین Ollama) متصل نیست.',
          'No AI engine (online or offline Ollama) is connected.'
        )
      );
      return;
    }

    const inputItems: Array<{ key: string; text: string }> = [];
    if (srcEntry.title) inputItems.push({ key: 'title', text: srcEntry.title });
    if (srcEntry.description) inputItems.push({ key: 'description', text: srcEntry.description });
    for (const f of extraFields) {
      if (srcEntry.extra[f.name]) {
        inputItems.push({ key: f.name, text: srcEntry.extra[f.name] });
      }
    }
    if (inputItems.length === 0) {
      warningMessage(
        mt('sb_trans_err_empty_source', 'متن زبان مبدأ خالی است.', 'The source language text is empty.')
      );
      return;
    }

    const resolvedGw =
      gatewayUrl ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('sb_gateway_base_url') || '' : '');

    setSingleTranslating(true);
    try {
      const out = await translateItemsDirect(prof, {
        sourceLanguage: srcEntry.code,
        targetLanguages: [targetCode],
        items: inputItems,
        customPrompt: batchCustomPrompt,
        gatewayUrl: resolvedGw,
        languagePrefix,
        token,
        uiLanguage: currentUiLang,
        localize: mt,
      });

      const translatedFields: Record<string, string> = {};
      for (const entry of out.entries) {
        if (entry.languageCode === targetCode && entry.translatedText?.trim()) {
          translatedFields[entry.key] = entry.translatedText.trim();
        }
      }

      if (Object.keys(translatedFields).length === 0) {
        warningMessage(
          resolveUiApiMessage(
            out.warnings[0],
            currentUiLang,
            mt(
              'sb_trans_single_none',
              `ترجمه‌ای برای زبان '${targetCode}' از هوش مصنوعی دریافت نشد.`,
              `No AI translation returned for language '${targetCode}'.`,
              { lang: targetCode }
            )
          )
        );
        return;
      }

      if (translatedFields.title) formik.setFieldValue('title', translatedFields.title);
      if (translatedFields.description) formik.setFieldValue('description', translatedFields.description);
      for (const f of extraFields) {
        if (translatedFields[f.name]) {
          formik.setFieldValue(f.name, translatedFields[f.name]);
        }
      }
      successMessage(
        mt(
          'sb_trans_single_ready',
          `ترجمه ${targetCode.toUpperCase()} آماده شد. پس از بررسی دکمه ذخیره را بزنید.`,
          `${targetCode.toUpperCase()} translation is ready. Review and click Save.`,
          { lang: targetCode.toUpperCase() }
        )
      );
    } catch (err: any) {
      errorMessage(
        resolveUiApiMessage(
          err?.message,
          currentUiLang,
          mt('sb_trans_single_error', 'خطا در ترجمه هوشمند.', 'AI translation failed.')
        )
      );
    } finally {
      setSingleTranslating(false);
    }
  };

  const handleShowAllChange = (next: boolean) => {
    if (!isControlledShowAll) {
      setInternalShowAll(next);
    }
    onShowAllLanguagesChange?.(next);
    if (!next) {
      setSelectedLang((prev) => (prev && translatedSet.has(prev) ? null : prev));
    }
  };

  const handleClose = () => {
    setSelectedLang(null);
    if (!isControlledShowAll) {
      setInternalShowAll(defaultShowAllLanguages);
    }
    onClose();
  };

  const allLanguagesTranslated = untranslatedCount === 0;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <span>
            {t('translations_title')} — {titleLabel}
          </span>
          <Button
            size="small"
            variant={batchOpen ? 'contained' : 'outlined'}
            color="secondary"
            startIcon={<AutoAwesomeRoundedIcon />}
            endIcon={batchOpen ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
            onClick={() => setBatchOpen((v) => !v)}
          >
            {mt(
              'sb_trans_batch_title',
              'ترجمه هوشمند دسته‌ای (AI / Ollama)',
              'Batch Auto-Translate (AI / Ollama)'
            )}
          </Button>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        {isFetching && <LinearProgress sx={{ mb: 2 }} />}

        {/* پنل ترجمه هوشمند دسته‌ای زبان‌های ترجمه‌نشده یا بازترجمه (آنلاین یا آفلاین Ollama) */}
        <Collapse in={batchOpen}>
          <Paper
            variant="outlined"
            sx={{ p: 2, mb: 2.5, borderRadius: 2, borderColor: 'secondary.main' }}
          >
            <Stack spacing={1.75}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <AutoAwesomeRoundedIcon color="secondary" fontSize="small" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {mt(
                      'sb_trans_batch_title',
                      'ترجمه هوشمند دسته‌ای زبان‌های ترجمه‌نشده (AI / Ollama)',
                      'Batch Auto-Translate Untranslated Languages (AI / Ollama)'
                    )}
                  </Typography>
                </Stack>
                {ollamaInfo?.available && (
                  <Chip
                    size="small"
                    color="success"
                    variant="outlined"
                    label={mt(
                      'sb_trans_ollama_online',
                      `Ollama آفلاین آماده است (${ollamaInfo.models.length} مدل)`,
                      `Offline Ollama Ready (${ollamaInfo.models.length} models)`,
                      { count: ollamaInfo.models.length }
                    )}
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
                  />
                )}
              </Stack>

              {batchSourceEntries.length === 0 ? (
                <Alert severity="info">
                  {mt(
                    'sb_trans_batch_need_source_info',
                    'ابتدا حداقل یک زبان (مثلاً فارسی یا انگلیسی) را با عنوان ثبت یا وارد کنید تا به عنوان زبان ورودی (مبدأ) به بقیه زبان‌ها ترجمه شود.',
                    'First register or enter at least one language (e.g., Persian or English) with a title to use as the source language.'
                  )}
                </Alert>
              ) : (
                <>
                  <Grid container spacing={1.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormControl size="small" fullWidth>
                        <InputLabel>
                          {mt('sb_trans_batch_source', 'زبان ورودی (مبدأ)', 'Source Language')}
                        </InputLabel>
                        <Select
                          label={mt('sb_trans_batch_source', 'زبان ورودی (مبدأ)', 'Source Language')}
                          value={batchSourceLang}
                          onChange={(e) => {
                            const nextSrc = String(e.target.value);
                            setBatchSourceLang(nextSrc);
                            setBatchTargetLangs((prev) => prev.filter((c) => c !== nextSrc));
                          }}
                        >
                          {batchSourceEntries.map((entry) => (
                            <MenuItem key={entry.code} value={entry.code}>
                              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                <LanguageFlag
                                  languageCode={entry.code}
                                  iranFlagSrc={iranFlagSrc}
                                  width={18}
                                  height={14}
                                />
                                <span>
                                  {entry.code.toUpperCase()} — {entry.title || entry.description}
                                </span>
                              </Stack>
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormControl size="small" fullWidth>
                        <InputLabel>
                          {mt(
                            'sb_trans_batch_provider',
                            'موتور هوش مصنوعی (آنلاین / آفلاین)',
                            'AI Provider (Online / Offline)'
                          )}
                        </InputLabel>
                        <Select
                          label={mt(
                            'sb_trans_batch_provider',
                            'موتور هوش مصنوعی (آنلاین / آفلاین)',
                            'AI Provider (Online / Offline)'
                          )}
                          value={selectedProfileId}
                          onChange={(e) => setSelectedProfileId(String(e.target.value))}
                        >
                          {availableBatchProfiles.length === 0 ? (
                            <MenuItem value="" disabled>
                              {mt(
                                'sb_trans_no_account',
                                'اکانتی متصل نشده (از دکمه AI مترجم مستقیم متصل کنید)',
                                'No account connected (connect via Direct AI Translator)'
                              )}
                            </MenuItem>
                          ) : (
                            availableBatchProfiles.map((p) => (
                              <MenuItem key={p.id} value={p.id}>
                                {AI_PROVIDER_PRESETS[p.providerType]?.shortLabel || p.providerType} — {p.modelName}
                                {p.accountLabel ? ` (${p.accountLabel})` : ''}
                              </MenuItem>
                            ))
                          )}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid size={{ xs: 12 }}>
                      <FormControl size="small" fullWidth>
                        <InputLabel>
                          {mt(
                            'sb_trans_batch_targets',
                            'زبان‌های خروجی ترجمه‌نشده',
                            'Untranslated Target Languages'
                          )}
                        </InputLabel>
                        <Select
                          multiple
                          input={
                            <OutlinedInput
                              label={mt(
                                'sb_trans_batch_targets',
                                'زبان‌های خروجی ترجمه‌نشده',
                                'Untranslated Target Languages'
                              )}
                            />
                          }
                          value={batchTargetLangs}
                          onChange={(e) =>
                            setBatchTargetLangs(
                              typeof e.target.value === 'string'
                                ? e.target.value.split(',')
                                : e.target.value
                            )
                          }
                          MenuProps={{ slotProps: { paper: { sx: { maxHeight: 320 } } } }}
                          renderValue={(selected) => (
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                              {selected.slice(0, 10).map((code) => (
                                <Chip
                                  key={code}
                                  size="small"
                                  icon={
                                    <LanguageFlag
                                      languageCode={code}
                                      iranFlagSrc={iranFlagSrc}
                                      width={16}
                                      height={12}
                                    />
                                  }
                                  label={code.toUpperCase()}
                                />
                              ))}
                              {selected.length > 10 && (
                                <Chip size="small" color="primary" label={`+${selected.length - 10}`} />
                              )}
                            </Box>
                          )}
                        >
                          <Box
                            sx={{
                              px: 2,
                              py: 1,
                              position: 'sticky',
                              top: 0,
                              bgcolor: 'background.paper',
                              zIndex: 1,
                            }}
                          >
                            <TextField
                              size="small"
                              fullWidth
                              placeholder={mt(
                                'sb_trans_search_placeholder',
                                'جستجوی کد یا نام زبان...',
                                'Search language code or name...'
                              )}
                              value={batchLangSearch}
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                              onChange={(e) => setBatchLangSearch(e.target.value)}
                            />
                          </Box>
                          {filteredBatchTargets.map((opt) => {
                            const regItem = existingByCode.get(opt.code);
                            const regHasContent = hasTranslationItemContent(regItem, extraFields);
                            const statusSuffix = regItem
                              ? !regHasContent
                                ? ` — [${mt('sb_trans_status_empty_short', 'خالی', 'Empty')}]`
                                : regItem.isApproved === false
                                ? ` — [${mt('sb_trans_status_unapproved_short', 'تأییدنشده', 'Unapproved')}]`
                                : ` — [${mt('sb_trans_status_saved_short', 'ثبت‌شده', 'Saved')}]`
                              : '';
                            return (
                              <MenuItem key={opt.code} value={opt.code}>
                                <Checkbox checked={batchTargetLangs.includes(opt.code)} />
                                <LanguageFlag
                                  languageCode={opt.code}
                                  regionCode={opt.regionCode}
                                  iranFlagSrc={iranFlagSrc}
                                  width={18}
                                  height={14}
                                  style={{ marginInlineEnd: 8 }}
                                />
                                <ListItemText
                                  primary={`${opt.code.toUpperCase()} — ${opt.nativeName}${
                                    opt.localizedName && opt.localizedName !== opt.nativeName
                                      ? ` (${opt.localizedName})`
                                      : ''
                                  }${statusSuffix}`}
                                />
                              </MenuItem>
                            );
                          })}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid size={{ xs: 12 }}>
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
                          'sb_trans_batch_custom_prompt_hint',
                          'مثال: این یک نام خاص است؛ به جای ترجمه معنایی، فقط معادل آوایی آن را به خط/الفبای زبان مقصد بنویس (مثلاً کوروش ← Kouroush و نه Cyrus)',
                          'e.g., Proper noun rule: transliterate phonetically instead of translating meaning (e.g. Kouroush instead of Cyrus).'
                        )}
                        value={batchCustomPrompt}
                        onChange={(e) => setBatchCustomPrompt(e.target.value)}
                      />
                      <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap', gap: 0.75 }}>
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
                            setBatchCustomPrompt(
                              'Proper names / nouns rule: DO NOT translate the semantic meaning of personal, historical, or proper names. Only write their phonetic transliteration in the target language script (for example, write "Kouroush" instead of "Cyrus").'
                            )
                          }
                        />
                        {batchCustomPrompt && (
                          <Chip
                            size="small"
                            variant="outlined"
                            clickable
                            label={mt('sb_trans_clear_prompt', 'پاک کردن پرامت', 'Clear Prompt')}
                            onClick={() => setBatchCustomPrompt('')}
                          />
                        )}
                      </Stack>
                    </Grid>
                  </Grid>

                  <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
                    <FormControlLabel
                      control={
                        <Switch
                          size="small"
                          checked={allowRetranslate}
                          onChange={(e) => setAllowRetranslate(e.target.checked)}
                        />
                      }
                      label={mt(
                        'sb_trans_allow_retranslate',
                        'شامل زبان‌های ثبت‌شده (بازترجمه با AI)',
                        'Include existing languages (re-translate)'
                      )}
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          size="small"
                          checked={batchAutoApprove}
                          onChange={(e) => setBatchAutoApprove(e.target.checked)}
                        />
                      }
                      label={mt(
                        'sb_trans_batch_auto_approve',
                        'تأیید خودکار پس از ترجمه',
                        'Auto-approve after translation'
                      )}
                    />
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() =>
                        setBatchTargetLangs(
                          untranslatedOptions
                            .filter((o) => TOP_BATCH_LANGS.includes(o.code) && o.code !== batchSourceLang)
                            .map((o) => o.code)
                        )
                      }
                    >
                      {mt('sb_trans_top10_untranslated', '۱۰ زبان پرتکرار ترجمه‌نشده', 'Top 10 Untranslated')}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() =>
                        setBatchTargetLangs(
                          untranslatedOptions
                            .filter((o) => o.code !== batchSourceLang)
                            .map((o) => o.code)
                        )
                      }
                    >
                      {mt(
                        'sb_trans_all_untranslated',
                        `همه زبان‌های ترجمه‌نشده (${untranslatedOptions.filter((o) => o.code !== batchSourceLang).length})`,
                        `All Untranslated (${untranslatedOptions.filter((o) => o.code !== batchSourceLang).length})`,
                        { count: untranslatedOptions.filter((o) => o.code !== batchSourceLang).length }
                      )}
                    </Button>
                    {unapprovedOrEmptyCodes.filter((c) => c !== batchSourceLang).length > 0 && (
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        onClick={() => {
                          setAllowRetranslate(true);
                          setBatchTargetLangs(unapprovedOrEmptyCodes.filter((c) => c !== batchSourceLang));
                        }}
                      >
                        {mt(
                          'sb_trans_unapproved_or_empty_btn',
                          `تأییدنشده / خالی (${unapprovedOrEmptyCodes.filter((c) => c !== batchSourceLang).length})`,
                          `Unapproved / Empty (${unapprovedOrEmptyCodes.filter((c) => c !== batchSourceLang).length})`,
                          { count: unapprovedOrEmptyCodes.filter((c) => c !== batchSourceLang).length }
                        )}
                      </Button>
                    )}
                    <Button size="small" color="inherit" onClick={() => setBatchTargetLangs([])}>
                      {mt('sb_trans_clear_selection', 'پاک کردن انتخاب', 'Clear Selection')}
                    </Button>
                    <Box sx={{ flexGrow: 1 }} />
                    <Button
                      size="small"
                      variant="contained"
                      color="secondary"
                      startIcon={<PlayArrowRoundedIcon />}
                      disabled={batchRunning || batchTargetLangs.length === 0}
                      onClick={handleBatchTranslate}
                    >
                      {batchRunning
                        ? mt(
                            'sb_trans_batch_running',
                            `در حال ترجمه و ذخیره (${batchProgress}%)...`,
                            `Translating & Saving (${batchProgress}%)...`,
                            { progress: batchProgress }
                          )
                        : mt(
                            'sb_trans_batch_run',
                            'ترجمه و ذخیره برای زبان‌های انتخاب‌شده',
                            'Translate & Save Selected Languages'
                          )}
                    </Button>
                  </Stack>

                  {batchRunning && <LinearProgress variant="determinate" value={batchProgress} />}
                  {batchWarnings.length > 0 && (
                    <Alert severity="warning" sx={{ maxHeight: 140, overflow: 'auto' }}>
                      {batchWarnings.map((w, idx) => (
                        <div key={idx}>{w}</div>
                      ))}
                    </Alert>
                  )}
                </>
              )}
            </Stack>
          </Paper>
        </Collapse>

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={1.25}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {t('translations_existing')} ({filteredExistingTranslations.length}
                  {filteredExistingTranslations.length !== translations.length
                    ? ` / ${translations.length}`
                    : ''}
                  )
                </Typography>
              </Stack>

              {translations.length > 0 && (
                <TextField
                  size="small"
                  fullWidth
                  value={existingSearch}
                  onChange={(e) => {
                    setExistingSearch(e.target.value);
                    setExistingPage(0);
                  }}
                  placeholder={mt(
                    'sb_trans_existing_search',
                    'جستجوی زبان ثبت‌شده (کد، نام زبان، عنوان...)...',
                    'Search registered translations (code, language, title)...'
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
              )}

              {translations.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  {t('translations_empty')}
                </Typography>
              ) : filteredExistingTranslations.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  {mt(
                    'sb_trans_existing_search_empty',
                    'ترجمه‌ای مطابق جستجوی شما یافت نشد.',
                    'No registered translations match your search.'
                  )}
                </Typography>
              ) : (
                <>
                  <List
                    dense
                    sx={{
                      maxHeight: 340,
                      overflow: 'auto',
                      border: (th) => `1px solid ${th.palette.divider}`,
                      borderRadius: 2,
                    }}
                  >
                    {pagedExistingTranslations.map((item) => {
                      const code = normalizeLanguageCode(item.languageCode, '');
                      const langMeta = langMetaMap.get(code);
                      const itemDir: 'rtl' | 'ltr' =
                        langMeta?.textDirection || getLanguageDirection(code);
                      const hasContent = hasTranslationItemContent(item, extraFields);
                      const canDelete = allowDeleteApproved || !item.isApproved || !hasContent;
                      return (
                        <ListItemButton
                          key={item.translationID || item.translationId || code}
                          selected={code === activeLang}
                          onClick={() => {
                            setSelectedLang(code);
                            if (!effectiveShowAll && !isControlledShowAll) {
                              setInternalShowAll(true);
                              onShowAllLanguagesChange?.(true);
                            }
                          }}
                        >
                          <ListItemText
                            primary={
                              <Stack spacing={0.5} sx={{ width: '100%' }}>
                                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                                  <LanguageFlag
                                    languageCode={code}
                                    iranFlagSrc={iranFlagSrc}
                                    width={20}
                                    height={15}
                                  />
                                  <Chip size="small" label={code.toUpperCase()} color="primary" />
                                  {!hasContent && (
                                    <Chip
                                      size="small"
                                      label={mt('sb_trans_badge_empty', 'خالی / ناقص', 'Empty / Incomplete')}
                                      color="error"
                                      variant="outlined"
                                    />
                                  )}
                                  {hasContent && item.isApproved === false && (
                                    <Chip
                                      size="small"
                                      label={mt('sb_trans_badge_unapproved', 'تأییدنشده', 'Unapproved')}
                                      color="warning"
                                      variant="outlined"
                                    />
                                  )}
                                  {langMeta?.nativeName && (
                                    <Typography variant="caption" color="text.secondary">
                                      {langMeta.nativeName}
                                    </Typography>
                                  )}
                                  <Chip
                                    size="small"
                                    variant="outlined"
                                    label={itemDir.toUpperCase()}
                                    sx={{ height: 18, fontSize: '0.65rem' }}
                                  />
                                </Stack>
                                <Typography
                                  variant="body2"
                                  dir={itemDir}
                                  style={{
                                    direction: itemDir,
                                    textAlign: itemDir === 'rtl' ? 'right' : 'left',
                                    unicodeBidi: 'plaintext',
                                  }}
                                  sx={{ fontWeight: 600, whiteSpace: 'normal', wordBreak: 'break-word' }}
                                >
                                  {item.title || '—'}
                                </Typography>
                              </Stack>
                            }
                            secondary={(() => {
                              const descPreview = stripHtmlForPreview(item.description);
                              return descPreview ? (
                                <Typography
                                  component="span"
                                  variant="caption"
                                  color="text.secondary"
                                  dir={itemDir}
                                  style={{
                                    display: '-webkit-box',
                                    WebkitLineClamp: 4,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                    direction: itemDir,
                                    textAlign: itemDir === 'rtl' ? 'right' : 'left',
                                    unicodeBidi: 'plaintext',
                                    whiteSpace: 'normal',
                                    wordBreak: 'break-word',
                                    lineHeight: 1.5,
                                    marginTop: 4,
                                  }}
                                >
                                  {descPreview}
                                </Typography>
                              ) : undefined;
                            })()}
                          />
                          {onDeleteTranslation && item.translationID && (
                            <Tooltip
                              title={
                                canDelete
                                  ? t('common_delete')
                                  : mt(
                                      'sb_trans_delete_locked',
                                      'ترجمه تأییدشده قابل حذف نیست؛ ابتدا تیک «تأیید شده» را بردارید و ذخیره کنید.',
                                      'Approved translation cannot be deleted; unapprove and save first.'
                                    )
                              }
                            >
                              <span>
                                <IconButton
                                  size="small"
                                  color="error"
                                  disabled={!canDelete}
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if (!canDelete) return;
                                    await onDeleteTranslation(item.translationID);
                                    if (code === activeLang && !effectiveShowAll) {
                                      setSelectedLang(null);
                                    }
                                  }}
                                >
                                  <DeleteOutlineRoundedIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                        </ListItemButton>
                      );
                    })}
                  </List>
                  <SayyehBanPagination
                    totalCount={filteredExistingTranslations.length}
                    page={existingPage}
                    zeroBased
                    pageSize={existingPageSize}
                    pageSizeOptions={[5, 10, 20, 50]}
                    onPageChange={(nextPage) => setExistingPage(nextPage)}
                    onPageSizeChange={(nextSize) => {
                      setExistingPageSize(nextSize);
                      setExistingPage(0);
                    }}
                    languageCode={currentUiLang}
                    maxVisibleButtons={3}
                  />
                </>
              )}
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Divider sx={{ display: { xs: 'block', md: 'none' }, mb: 2 }} />
            <Stack
              component="form"
              id="sb-entity-translation-form"
              spacing={2}
              noValidate
              onSubmit={formik.handleSubmit}
            >
              <TranslationLanguageSelect
                languages={languages}
                localizedLanguages={localizedLanguages}
                extraLocalizedLanguages={extraLocalizedLanguages}
                iranFlagSrc={iranFlagSrc}
                translatedLanguageCodes={translatedCodes}
                showAllLanguages={effectiveShowAll}
                onShowAllLanguagesChange={handleShowAllChange}
                onRemoteSearch={onSearchLanguages}
                languageCode={currentUiLang}
                label={t('common_language')}
                required
                value={formik.values.languageCode}
                error={Boolean(formik.touched.languageCode && formik.errors.languageCode)}
                helperText={
                  formik.touched.languageCode && formik.errors.languageCode
                    ? String(formik.errors.languageCode)
                    : undefined
                }
                onChange={(code) => {
                  formik.setFieldTouched('languageCode', true, false);
                  setSelectedLang(code || null);
                }}
              />
              {!effectiveShowAll && allLanguagesTranslated && (
                <Alert severity="success" variant="outlined">
                  {mt(
                    'sb_trans_all_done_empty',
                    'همه زبان‌ها برای این رکورد ترجمه شده‌اند.',
                    'All languages have been translated for this record.'
                  )}
                </Alert>
              )}
              <TextField
                fullWidth
                required={requireTitle}
                name="title"
                label={t('common_title')}
                value={formik.values.title}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={Boolean(formik.touched.title && formik.errors.title)}
                helperText={formik.touched.title && formik.errors.title ? String(formik.errors.title) : undefined}
                slotProps={{
                  htmlInput: {
                    ...(titleMaxLength > 0 ? { maxLength: titleMaxLength } : {}),
                    dir: activeTargetDir,
                    style: {
                      direction: activeTargetDir,
                      textAlign: activeTargetDir === 'rtl' ? 'right' : 'left',
                      unicodeBidi: 'plaintext',
                    },
                  },
                }}
              />
              {descriptionRichEditor ? (
                <SayyehBanRichEditor
                  label={t('common_description')}
                  value={String(formik.values.description || '')}
                  onChange={(nextHtml) => formik.setFieldValue('description', nextHtml)}
                  languageCode={selectedLang || currentUiLang}
                  dir={activeTargetDir}
                  maxLength={descriptionMaxLength > 0 ? descriptionMaxLength : 4000}
                  minHeight={180}
                  error={Boolean(formik.touched.description && formik.errors.description)}
                  helperText={
                    formik.touched.description && formik.errors.description
                      ? String(formik.errors.description)
                      : undefined
                  }
                  onUploadImage={onUploadDescriptionImage}
                  onFetchMediaLibrary={onFetchDescriptionMediaLibrary}
                  onDeleteMediaItem={onDeleteDescriptionMediaItem}
                />
              ) : (
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  name="description"
                  label={t('common_description')}
                  value={formik.values.description}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={Boolean(formik.touched.description && formik.errors.description)}
                  helperText={
                    formik.touched.description && formik.errors.description
                      ? String(formik.errors.description)
                      : descriptionMaxLength > 0
                        ? `${String(formik.values.description || '').length} / ${descriptionMaxLength}`
                        : undefined
                  }
                  sx={{ '& textarea': { resize: 'vertical', minHeight: 72 } }}
                  slotProps={{
                    htmlInput: {
                      ...(descriptionMaxLength > 0 ? { maxLength: descriptionMaxLength } : {}),
                      dir: activeTargetDir,
                      style: {
                        direction: activeTargetDir,
                        textAlign: activeTargetDir === 'rtl' ? 'right' : 'left',
                        unicodeBidi: 'plaintext',
                      },
                    },
                  }}
                />
              )}
              {extraFields.map((field) => (
                <TextField
                  key={field.name}
                  fullWidth
                  multiline={field.multiline}
                  rows={field.rows ?? 3}
                  name={field.name}
                  label={field.label}
                  value={formik.values[field.name] ?? ''}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={Boolean(formik.touched[field.name] && formik.errors[field.name])}
                  helperText={
                    formik.touched[field.name] && formik.errors[field.name]
                      ? String(formik.errors[field.name])
                      : undefined
                  }
                  sx={field.multiline ? { '& textarea': { resize: 'vertical', minHeight: 64 } } : undefined}
                  slotProps={{
                    htmlInput: {
                      ...(field.maxLength ? { maxLength: field.maxLength } : {}),
                      dir: activeTargetDir,
                      style: {
                        direction: activeTargetDir,
                        textAlign: activeTargetDir === 'rtl' ? 'right' : 'left',
                        unicodeBidi: 'plaintext',
                      },
                    },
                  }}
                />
              ))}
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <FormControlLabel
                  control={
                    <Switch
                      name="isApproved"
                      checked={Boolean(formik.values.isApproved)}
                      onChange={(e) => formik.setFieldValue('isApproved', e.target.checked)}
                    />
                  }
                  label={t('translations_approved')}
                />
                <Button
                  size="small"
                  variant="outlined"
                  color="secondary"
                  startIcon={<AutoAwesomeRoundedIcon />}
                  disabled={
                    singleTranslating ||
                    batchRunning ||
                    !formik.values.languageCode ||
                    availableBatchProfiles.length === 0 ||
                    batchSourceEntries.filter((s) => s.code !== normalizeLanguageCode(formik.values.languageCode, '')).length === 0
                  }
                  onClick={handleSingleAiTranslate}
                >
                  {singleTranslating
                    ? mt('sb_trans_single_translating', 'در حال ترجمه...', 'Translating...')
                    : mt(
                        'sb_trans_single_ai',
                        'ترجمه این زبان با AI / Ollama',
                        'Translate This Language with AI / Ollama'
                      )}
                </Button>
              </Stack>
            </Stack>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose}>{t('common_cancel')}</Button>
        <Button
          type="submit"
          form="sb-entity-translation-form"
          variant="contained"
          disabled={saving || batchRunning}
        >
          {t('common_save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SharedEntityTranslationsDialog;
