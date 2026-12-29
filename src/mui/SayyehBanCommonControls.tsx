import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  ButtonProps,
  CircularProgress,
  IconButton,
  Paper,
  PaperProps,
  Stack,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import AddPhotoAlternateRoundedIcon from '@mui/icons-material/AddPhotoAlternateRounded';
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded';
import { SayyehBanImageSlideModal } from './SayyehBanImageSlideModal';
import { SayyehBanSelect, SayyehBanSelectProps } from './SayyehBanSelect';
import { useMuiTranslator } from './muiI18n';

/* ============================================================================
 * 1. SayyehBanButton (React/MUI equivalent of CommonControls/Btn.cs)
 * ==========================================================================*/
export interface SayyehBanButtonProps extends ButtonProps {
  cornerRadius?: number;
  glowColor?: string;
  loading?: boolean;
}

export const SayyehBanButton: React.FC<SayyehBanButtonProps> = ({
  cornerRadius = 8,
  glowColor,
  loading = false,
  disabled,
  children,
  startIcon,
  sx,
  ...rest
}) => {
  const theme = useTheme();
  const glow = glowColor || theme.palette.primary.main;
  return (
    <Button
      {...rest}
      disabled={Boolean(disabled || loading)}
      startIcon={loading ? <CircularProgress size={16} color="inherit" /> : startIcon}
      sx={[
        {
          borderRadius: `${cornerRadius}px`,
          cursor: 'pointer',
          fontWeight: 700,
          textTransform: 'none',
          transition: 'transform 0.14s ease, box-shadow 0.18s ease, background-color 0.18s ease',
          '&:hover:not(:disabled)': {
            boxShadow: `0 6px 18px ${alpha(glow, 0.32)}`,
          },
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {children}
    </Button>
  );
};

/* ============================================================================
 * 2. SayyehBanGlassPanel (React/MUI equivalent of CommonControls/PanelGlass.cs)
 * ==========================================================================*/
export interface SayyehBanGlassPanelProps extends PaperProps {
  title?: string;
  titleAlignment?: 'left' | 'center' | 'right';
  glassColor?: string;
  headerActions?: React.ReactNode;
}

export const SayyehBanGlassPanel: React.FC<SayyehBanGlassPanelProps> = ({
  title,
  titleAlignment = 'right',
  glassColor,
  headerActions,
  children,
  sx,
  ...rest
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const baseColor = glassColor || theme.palette.primary.main;

  return (
    <Paper
      variant="outlined"
      {...rest}
      sx={[
        {
          borderRadius: 3,
          overflow: 'hidden',
          backdropFilter: 'blur(12px)',
          bgcolor: isDark
            ? alpha(theme.palette.background.paper, 0.78)
            : alpha(theme.palette.background.paper, 0.85),
          borderColor: alpha(baseColor, 0.28),
          boxShadow: isDark
            ? `0 8px 30px ${alpha('#020617', 0.45)}`
            : `0 8px 24px ${alpha('#0F172A', 0.08)}`,
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {(title || headerActions) && (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            px: 2,
            py: 1.15,
            alignItems: 'center',
            justifyContent:
              titleAlignment === 'center' ? 'center' : 'space-between',
            background: `linear-gradient(135deg, ${alpha(baseColor, isDark ? 0.22 : 0.14)}, ${alpha(baseColor, 0.04)})`,
            borderBottom: `1px solid ${alpha(baseColor, 0.2)}`,
          }}
        >
          {title && (
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 800,
                textAlign: titleAlignment,
                flex: titleAlignment === 'center' ? '0 1 auto' : 1,
              }}
            >
              {title}
            </Typography>
          )}
          {headerActions}
        </Stack>
      )}
      <Box sx={{ p: 2 }}>{children}</Box>
    </Paper>
  );
};

/* ============================================================================
 * 3. SayyehBanPicBox & SayyehBanPicBoxShow (React/MUI equivalents of PicBox.cs & PicBoxShow.cs)
 * ==========================================================================*/
export interface SayyehBanPicBoxProps {
  /** Image source URL, data URI, or raw base64. */
  src?: string | null;
  /** File change callback (provides File + base64 dataUrl). */
  onImageChange?: (file: File | null, dataUrl: string | null) => void;
  /** Width in px or CSS string (default: 140). */
  width?: number | string;
  /** Height in px or CSS string (default: 140). */
  height?: number | string;
  /** Read-only viewer mode (matches PicBoxShow.cs). */
  readOnly?: boolean;
  /** Alt / title label. */
  title?: string;
  /** Accepted image MIME types. */
  accept?: string;
  /** Language hint for tooltips. */
  languageCode?: string;
  /** Border radius (default: 12px). */
  borderRadius?: number | string;
}

function normalizeImageSrc(src?: string | null): string {
  if (!src) return '';
  const s = src.trim();
  if (!s) return '';
  if (
    s.startsWith('http://') ||
    s.startsWith('https://') ||
    s.startsWith('data:') ||
    s.startsWith('blob:') ||
    s.startsWith('/')
  ) {
    return s;
  }
  return `data:image/jpeg;base64,${s}`;
}

export const SayyehBanPicBox: React.FC<SayyehBanPicBoxProps> = ({
  src,
  onImageChange,
  width = 140,
  height = 140,
  readOnly = false,
  title,
  accept = 'image/*',
  languageCode,
  borderRadius = 2.5,
}) => {
  const { mt } = useMuiTranslator(languageCode, 'rtl');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [localSrc, setLocalSrc] = useState<string>('');
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    setLocalSrc(normalizeImageSrc(src));
  }, [src]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setLocalSrc(dataUrl);
      onImageChange?.(file, dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLocalSrc('');
    onImageChange?.(null, null);
  };

  return (
    <>
      <Box
        onClick={() => {
          if (localSrc) {
            setPreviewOpen(true);
          } else if (!readOnly) {
            fileInputRef.current?.click();
          }
        }}
        onDoubleClick={() => {
          if (!readOnly) fileInputRef.current?.click();
        }}
        sx={{
          position: 'relative',
          width,
          height,
          borderRadius,
          border: '1px dashed',
          borderColor: localSrc ? 'divider' : 'primary.main',
          bgcolor: 'action.hover',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          cursor: localSrc || !readOnly ? 'pointer' : 'default',
          userSelect: 'none',
        }}
      >
        {!readOnly && (
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            hidden
            onChange={handleFilePick}
          />
        )}

        {localSrc ? (
          <>
            <Box
              component="img"
              src={localSrc}
              alt={title || mt('sb_picbox_preview', 'مشاهده تصویر', 'Preview image')}
              sx={{
                width: '100%',
                height: '100%',
                objectFit: readOnly ? 'contain' : 'cover',
              }}
            />
            {!readOnly && (
              <Tooltip title={mt('sb_picbox_remove', 'حذف تصویر', 'Remove image')}>
                <IconButton
                  size="small"
                  onClick={handleClear}
                  sx={{
                    position: 'absolute',
                    top: 4,
                    right: 4,
                    width: 22,
                    height: 22,
                    bgcolor: 'error.main',
                    color: 'common.white',
                    '&:hover': { bgcolor: 'error.dark' },
                  }}
                >
                  <CloseRoundedIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title={mt('sb_picbox_preview', 'مشاهده تصویر', 'Preview image')}>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreviewOpen(true);
                }}
                sx={{
                  position: 'absolute',
                  bottom: 4,
                  right: 4,
                  width: 24,
                  height: 24,
                  bgcolor: alpha('#000000', 0.55),
                  color: 'common.white',
                  '&:hover': { bgcolor: alpha('#000000', 0.8) },
                }}
              >
                <ZoomInRoundedIcon sx={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
          </>
        ) : (
          <Stack spacing={0.5} sx={{ alignItems: 'center', p: 1, textAlign: 'center' }}>
            <AddPhotoAlternateRoundedIcon color="action" />
            <Typography variant="caption" color="text.secondary">
              {readOnly
                ? title || '—'
                : title || mt('sb_picbox_choose', 'انتخاب تصویر...', 'Choose image...')}
            </Typography>
          </Stack>
        )}
      </Box>

      {localSrc && (
        <SayyehBanImageSlideModal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          images={[{ id: localSrc, src: localSrc, title: title || '' }]}
          initialIndex={0}
          title={title}
        />
      )}
    </>
  );
};

export const SayyehBanPicBoxShow: React.FC<Omit<SayyehBanPicBoxProps, 'readOnly' | 'onImageChange'>> = (
  props
) => <SayyehBanPicBox {...props} readOnly />;

/* ============================================================================
 * 4. SayyehBanComboBox (alias for SayyehBanSelect matching CommonControls/cmbbox.cs)
 * ==========================================================================*/
export type SayyehBanComboBoxProps<T = any> = SayyehBanSelectProps<T>;

export function SayyehBanComboBox<T = any>(props: SayyehBanComboBoxProps<T>) {
  return <SayyehBanSelect<T> {...props} />;
}
