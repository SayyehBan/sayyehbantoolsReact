import React, { useMemo, useState } from 'react';
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  LinearProgress,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { useFormik } from 'formik';
import { useTranslation } from 'react-i18next';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { errorMessage, successMessage } from '../utilities/messages';
import { packageDiagnosticsBridge } from '../diagnostics/originClassifier';
import { LanguageRecord } from './useLanguages';
import { LanguageFlag } from './LanguageFlag';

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
  translations?: any[];
  isFetching?: boolean;
  saving?: boolean;
  requireTitle?: boolean;
  extraFields?: TranslationExtraField[];
  onSaveTranslation: (payload: Record<string, any>) => Promise<any>;
  onDeleteTranslation?: (translationId: number | string) => Promise<void> | void;
  onClose: () => void;
}

export const SharedEntityTranslationsDialog: React.FC<SharedEntityTranslationsDialogProps> = ({
  open,
  titleLabel,
  languages,
  translations = [],
  isFetching = false,
  saving = false,
  requireTitle = false,
  extraFields = [],
  onSaveTranslation,
  onDeleteTranslation,
  onClose,
}) => {
  const { t, i18n } = useTranslation();
  const [selectedLang, setSelectedLang] = useState<string | null>(null);

  const activeLang = selectedLang || normalizeLanguageCode(i18n.language);

  const existing = useMemo(
    () =>
      translations.find(
        (item) => normalizeLanguageCode(item.languageCode) === activeLang
      ) || null,
    [translations, activeLang]
  );

  const extraInitials = useMemo(() => {
    const out: Record<string, string> = {};
    for (const f of extraFields) {
      out[f.name] = existing?.[f.name] || '';
    }
    return out;
  }, [extraFields, existing]);

  const formik = useFormik<Record<string, any>>({
    enableReinitialize: true,
    initialValues: {
      languageCode: activeLang,
      title: existing?.title || '',
      description: existing?.description || '',
      isApproved: existing?.isApproved ?? true,
      ...extraInitials,
    },
    onSubmit: async (values) => {
      try {
        const extraPayload: Record<string, any> = {};
        for (const f of extraFields) {
          extraPayload[f.name] = String(values[f.name] ?? '').trim() || null;
        }
        const res = await onSaveTranslation({
          languageCode: normalizeLanguageCode(values.languageCode),
          title: String(values.title ?? '').trim() || null,
          description: String(values.description ?? '').trim() || null,
          isApproved: Boolean(values.isApproved),
          ...extraPayload,
        });
        if (res?.success === false) {
          errorMessage(res.message || t('common_error_network'));
          return;
        }
        successMessage(res?.message || t('translations_save_success'));
      } catch (err: any) {
        packageDiagnosticsBridge.reportError(
          'EntityTranslationsDialog.onSubmit',
          'TRANSLATIONS_SAVE_ERROR',
          err?.data?.message || err?.message || 'Failed to save translation',
          err
        );
        errorMessage(err?.data?.message || err?.data || t('common_error_network'));
      }
    },
  });

  const languageOptions = useMemo(() => {
    const list = Array.isArray(languages) ? languages : [];
    const seen = new Set<string>();
    const out: Array<{ code: string; label: string }> = [];
    for (const item of list) {
      const code = normalizeLanguageCode(item.languageCode);
      if (!seen.has(code)) {
        seen.add(code);
        out.push({
          code,
          label: `${item.localizedLanguageNames || item.languageName || code} (${code})`,
        });
      }
    }
    if (!seen.has(activeLang)) {
      out.unshift({ code: activeLang, label: activeLang });
    }
    return out;
  }, [languages, activeLang]);

  const handleClose = () => {
    setSelectedLang(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {t('translations_title')} — {titleLabel}
      </DialogTitle>
      <DialogContent dividers>
        {isFetching && <LinearProgress sx={{ mb: 2 }} />}
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>
              {t('translations_existing')} ({translations.length})
            </Typography>
            {translations.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                {t('translations_empty')}
              </Typography>
            ) : (
              <List
                dense
                sx={{
                  maxHeight: 340,
                  overflow: 'auto',
                  border: (th) => `1px solid ${th.palette.divider}`,
                  borderRadius: 2,
                }}
              >
                {translations.map((item) => {
                  const code = normalizeLanguageCode(item.languageCode);
                  return (
                    <ListItemButton
                      key={item.translationID || code}
                      selected={code === activeLang}
                      onClick={() => setSelectedLang(code)}
                    >
                      <ListItemText
                        primary={
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <LanguageFlag languageCode={code} width={20} height={15} />
                            <Chip size="small" label={code.toUpperCase()} color="primary" />
                            <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                              {item.title || '—'}
                            </Typography>
                          </Stack>
                        }
                        secondary={item.description || ''}
                      />
                      {onDeleteTranslation && item.translationID && (
                        <Tooltip title={t('common_delete')}>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTranslation(item.translationID);
                            }}
                          >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </ListItemButton>
                  );
                })}
              </List>
            )}
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Divider sx={{ display: { xs: 'block', md: 'none' }, mb: 2 }} />
            <Stack
              component="form"
              id="sb-entity-translation-form"
              spacing={2}
              onSubmit={formik.handleSubmit}
            >
              <TextField
                select
                fullWidth
                name="languageCode"
                label={t('common_language')}
                value={formik.values.languageCode}
                onChange={(e) => setSelectedLang(normalizeLanguageCode(e.target.value))}
              >
                {languageOptions.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <LanguageFlag languageCode={lang.code} width={20} height={15} />
                      <span>{lang.label}</span>
                    </Stack>
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                fullWidth
                required={requireTitle}
                name="title"
                label={t('common_title')}
                value={formik.values.title}
                onChange={formik.handleChange}
                slotProps={{ htmlInput: { maxLength: 200 } }}
              />
              <TextField
                fullWidth
                multiline
                rows={2}
                name="description"
                label={t('common_description')}
                value={formik.values.description}
                onChange={formik.handleChange}
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />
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
                  slotProps={field.maxLength ? { htmlInput: { maxLength: field.maxLength } } : undefined}
                />
              ))}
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
          disabled={saving || (requireTitle && !String(formik.values.title ?? '').trim())}
        >
          {t('common_save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SharedEntityTranslationsDialog;
