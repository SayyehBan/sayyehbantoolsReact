import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DeleteForeverRoundedIcon from '@mui/icons-material/DeleteForeverRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { useMuiTranslator, type MuiTranslateVars } from './muiI18n';

export type SayyehBanDialogVariant =
  | 'confirm'
  | 'danger'
  | 'warning'
  | 'info'
  | 'success'
  | 'error';

export interface SayyehBanDialogOptions {
  variant?: SayyehBanDialogVariant;
  titleKey?: string;
  titleFallbackFa?: string;
  titleFallbackEn?: string;
  title?: string;
  messageKey?: string;
  messageFallbackFa?: string;
  messageFallbackEn?: string;
  message?: string;
  detailsKey?: string;
  detailsFallbackFa?: string;
  detailsFallbackEn?: string;
  details?: string;
  vars?: MuiTranslateVars;
  confirmTextKey?: string;
  confirmTextFallbackFa?: string;
  confirmTextFallbackEn?: string;
  confirmText?: string;
  cancelTextKey?: string;
  cancelTextFallbackFa?: string;
  cancelTextFallbackEn?: string;
  cancelText?: string;
  hideCancel?: boolean;
  languageCode?: string;
  maxWidth?: 'xs' | 'sm' | 'md';
  disableBackdropClose?: boolean;
}

export interface SayyehBanDialogProps extends SayyehBanDialogOptions {
  open: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

interface VariantMeta {
  palette: 'primary' | 'error' | 'warning' | 'info' | 'success';
  titleKey: string;
  titleFa: string;
  titleEn: string;
  confirmKey: string;
  confirmFa: string;
  confirmEn: string;
  Icon: React.ComponentType<{ sx?: any }>;
}

const VARIANT_META: Record<SayyehBanDialogVariant, VariantMeta> = {
  confirm: {
    palette: 'primary',
    titleKey: 'sb_dialog_confirm_title',
    titleFa: 'تأیید عملیات',
    titleEn: 'Confirm Action',
    confirmKey: 'sb_dialog_confirm_btn',
    confirmFa: 'تأیید',
    confirmEn: 'Confirm',
    Icon: HelpOutlineRoundedIcon,
  },
  danger: {
    palette: 'error',
    titleKey: 'sb_dialog_delete_title',
    titleFa: 'تأیید حذف',
    titleEn: 'Confirm Deletion',
    confirmKey: 'sb_dialog_delete_btn',
    confirmFa: 'حذف',
    confirmEn: 'Delete',
    Icon: DeleteForeverRoundedIcon,
  },
  warning: {
    palette: 'warning',
    titleKey: 'sb_dialog_warning_title',
    titleFa: 'هشدار',
    titleEn: 'Warning',
    confirmKey: 'sb_dialog_proceed_btn',
    confirmFa: 'ادامه',
    confirmEn: 'Continue',
    Icon: WarningAmberRoundedIcon,
  },
  info: {
    palette: 'info',
    titleKey: 'sb_dialog_info_title',
    titleFa: 'اطلاع‌رسانی',
    titleEn: 'Information',
    confirmKey: 'sb_dialog_ok_btn',
    confirmFa: 'متوجه شدم',
    confirmEn: 'OK',
    Icon: InfoOutlinedIcon,
  },
  success: {
    palette: 'success',
    titleKey: 'sb_dialog_success_title',
    titleFa: 'عملیات موفق',
    titleEn: 'Success',
    confirmKey: 'sb_dialog_ok_btn',
    confirmFa: 'تأیید',
    confirmEn: 'OK',
    Icon: CheckCircleOutlineRoundedIcon,
  },
  error: {
    palette: 'error',
    titleKey: 'sb_dialog_error_title',
    titleFa: 'خطا',
    titleEn: 'Error',
    confirmKey: 'sb_dialog_ok_btn',
    confirmFa: 'متوجه شدم',
    confirmEn: 'OK',
    Icon: ErrorOutlineRoundedIcon,
  },
};

function interpolatePlain(text: string, vars?: MuiTranslateVars): string {
  if (!vars) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

function resolveField(
  mt: (key: string, fa: string, en: string, vars?: MuiTranslateVars) => string,
  key?: string,
  fallbackFa?: string,
  fallbackEn?: string,
  literal?: string,
  vars?: MuiTranslateVars,
  defaultKey?: string,
  defaultFa?: string,
  defaultEn?: string
): string {
  if (key) {
    return mt(key, fallbackFa || literal || defaultFa || key, fallbackEn || literal || defaultEn || key, vars);
  }
  if (literal) {
    return interpolatePlain(literal, vars);
  }
  if (fallbackFa || fallbackEn) {
    return mt(defaultKey || '__literal__', fallbackFa || fallbackEn || '', fallbackEn || fallbackFa || '', vars);
  }
  if (defaultKey) {
    return mt(defaultKey, defaultFa || '', defaultEn || '', vars);
  }
  return '';
}

/**
 * Reusable, parameterized, 99-language MUI Confirm & Alert dialog replacing browser native window.confirm / window.alert.
 * Dynamically updates its localized text whenever the active UI language changes.
 */
export const SayyehBanDialog: React.FC<SayyehBanDialogProps> = ({
  open,
  variant = 'confirm',
  titleKey,
  titleFallbackFa,
  titleFallbackEn,
  title,
  messageKey,
  messageFallbackFa,
  messageFallbackEn,
  message,
  detailsKey,
  detailsFallbackFa,
  detailsFallbackEn,
  details,
  vars,
  confirmTextKey,
  confirmTextFallbackFa,
  confirmTextFallbackEn,
  confirmText,
  cancelTextKey,
  cancelTextFallbackFa,
  cancelTextFallbackEn,
  cancelText,
  hideCancel = false,
  languageCode,
  maxWidth = 'xs',
  disableBackdropClose = false,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const theme = useTheme();
  const { isRtl, mt } = useMuiTranslator(languageCode);
  const meta = VARIANT_META[variant] || VARIANT_META.confirm;
  const IconComp = meta.Icon;
  const accentColor = theme.palette[meta.palette]?.main || theme.palette.primary.main;

  const resolvedTitle = resolveField(
    mt,
    titleKey,
    titleFallbackFa,
    titleFallbackEn,
    title,
    vars,
    meta.titleKey,
    meta.titleFa,
    meta.titleEn
  );

  const resolvedMessage = resolveField(
    mt,
    messageKey,
    messageFallbackFa,
    messageFallbackEn,
    message,
    vars
  );

  const resolvedDetails = resolveField(
    mt,
    detailsKey,
    detailsFallbackFa,
    detailsFallbackEn,
    details,
    vars
  );

  const resolvedConfirm = hideCancel
    ? resolveField(
        mt,
        confirmTextKey || 'sb_dialog_ok_btn',
        confirmTextFallbackFa,
        confirmTextFallbackEn,
        confirmText,
        vars,
        'sb_dialog_ok_btn',
        'متوجه شدم',
        'OK'
      )
    : resolveField(
        mt,
        confirmTextKey,
        confirmTextFallbackFa,
        confirmTextFallbackEn,
        confirmText,
        vars,
        meta.confirmKey,
        meta.confirmFa,
        meta.confirmEn
      );

  const resolvedCancel = resolveField(
    mt,
    cancelTextKey || 'sb_common_cancel',
    cancelTextFallbackFa,
    cancelTextFallbackEn,
    cancelText,
    vars,
    'sb_common_cancel',
    'انصراف',
    'Cancel'
  );

  const alertSeverity =
    meta.palette === 'primary' ? 'info' : meta.palette;

  return (
    <Dialog
      open={open}
      onClose={(_e, reason) => {
        if (loading) return;
        if (disableBackdropClose && reason === 'backdropClick') return;
        onCancel();
      }}
      maxWidth={maxWidth}
      fullWidth
      dir={isRtl ? 'rtl' : 'ltr'}
      slotProps={{
        paper: {
          sx: {
            borderRadius: 3,
            borderTop: `4px solid ${accentColor}`,
            overflow: 'hidden',
          },
        },
      }}
    >
      <DialogTitle sx={{ pb: 1, pt: 2, px: 2.5 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                bgcolor: alpha(accentColor, 0.14),
                color: accentColor,
              }}
            >
              <IconComp sx={{ fontSize: 24 }} />
            </Box>
            <Typography variant="h6" component="span" sx={{ fontWeight: 700, fontSize: '1.05rem' }}>
              {resolvedTitle}
            </Typography>
          </Stack>
          <IconButton
            size="small"
            aria-label={resolvedCancel}
            disabled={loading}
            onClick={onCancel}
            sx={{ color: 'text.secondary' }}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ px: 2.5, py: 1.5 }}>
        <Stack spacing={1.5}>
          {resolvedMessage && (
            <Typography variant="body1" sx={{ whiteSpace: 'pre-line', lineHeight: 1.65 }}>
              {resolvedMessage}
            </Typography>
          )}
          {resolvedDetails && (
            <Alert severity={alertSeverity} variant="outlined" sx={{ borderRadius: 2, py: 0.5 }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                {resolvedDetails}
              </Typography>
            </Alert>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 2.5, pb: 2, pt: 1, gap: 1 }}>
        {!hideCancel && (
          <Button
            variant="outlined"
            color="inherit"
            disabled={loading}
            onClick={onCancel}
            sx={{ borderRadius: 2, minWidth: 88 }}
          >
            {resolvedCancel}
          </Button>
        )}
        <Button
          variant="contained"
          color={meta.palette}
          disabled={loading}
          autoFocus
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : undefined}
          onClick={onConfirm}
          sx={{ borderRadius: 2, minWidth: 96, fontWeight: 700 }}
        >
          {resolvedConfirm}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export interface SayyehBanDialogContextValue {
  confirm: (options: SayyehBanDialogOptions) => Promise<boolean>;
  alert: (options: Omit<SayyehBanDialogOptions, 'hideCancel'>) => Promise<void>;
}

const SayyehBanDialogContext = createContext<SayyehBanDialogContextValue | null>(null);

interface PendingDialogState {
  options: SayyehBanDialogOptions;
  isAlert: boolean;
  resolve: (value: any) => void;
}

/**
 * Standalone hook for apps/components that do not wrap with SayyehBanDialogProvider.
 * Returns { confirm, alert, DialogElement }.
 */
export function useConfirmDialog(): SayyehBanDialogContextValue & { DialogElement: React.ReactNode } {
  const [current, setCurrent] = useState<PendingDialogState | null>(null);
  const currentRef = useRef<PendingDialogState | null>(null);

  const openDialog = useCallback((options: SayyehBanDialogOptions, isAlert: boolean) => {
    if (currentRef.current) {
      currentRef.current.resolve(currentRef.current.isAlert ? undefined : false);
    }
    return new Promise<any>((resolve) => {
      const next: PendingDialogState = { options, isAlert, resolve };
      currentRef.current = next;
      setCurrent(next);
    });
  }, []);

  const confirm = useCallback(
    (options: SayyehBanDialogOptions) => openDialog(options, false) as Promise<boolean>,
    [openDialog]
  );

  const alert = useCallback(
    (options: Omit<SayyehBanDialogOptions, 'hideCancel'>) =>
      openDialog({ variant: 'info', ...options, hideCancel: true }, true) as Promise<void>,
    [openDialog]
  );

  const handleClose = useCallback((accepted: boolean) => {
    const active = currentRef.current;
    currentRef.current = null;
    setCurrent(null);
    if (active) {
      active.resolve(active.isAlert ? undefined : accepted);
    }
  }, []);

  const DialogElement = (
    <SayyehBanDialog
      open={Boolean(current)}
      {...(current?.options || {})}
      hideCancel={current?.isAlert || current?.options.hideCancel}
      onConfirm={() => handleClose(true)}
      onCancel={() => handleClose(false)}
    />
  );

  return { confirm, alert, DialogElement };
}

/**
 * Context provider rendering a single shared SayyehBanDialog inside the active MUI Theme + i18next tree.
 */
export const SayyehBanDialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { confirm, alert, DialogElement } = useConfirmDialog();
  const value = useMemo<SayyehBanDialogContextValue>(() => ({ confirm, alert }), [confirm, alert]);

  return (
    <SayyehBanDialogContext.Provider value={value}>
      {children}
      {DialogElement}
    </SayyehBanDialogContext.Provider>
  );
};

export function useSayyehBanDialog(): SayyehBanDialogContextValue {
  const ctx = useContext(SayyehBanDialogContext);
  if (!ctx) {
    throw new Error('useSayyehBanDialog must be used inside SayyehBanDialogProvider');
  }
  return ctx;
}
