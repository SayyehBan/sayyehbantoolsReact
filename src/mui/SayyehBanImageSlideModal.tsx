import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded';
import ZoomOutRoundedIcon from '@mui/icons-material/ZoomOutRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import { useMuiTranslator } from './muiI18n';

export interface SlideImageItem {
  id?: string | number;
  src: string;
  title?: string;
  subtitle?: string;
  fileName?: string;
}

export interface SayyehBanImageSlideModalProps {
  open: boolean;
  onClose: () => void;
  images: SlideImageItem[];
  initialIndex?: number;
  title?: string;
}

export const SayyehBanImageSlideModal: React.FC<SayyehBanImageSlideModalProps> = ({
  open,
  onClose,
  images = [],
  initialIndex = 0,
  title,
}) => {
  const { mt } = useMuiTranslator();
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (open) {
      setIndex(Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1)));
      setZoom(1);
    }
  }, [open, initialIndex, images.length]);

  const current = images[index] || null;
  const hasMultiple = images.length > 1;

  const goPrev = useCallback(() => {
    if (!hasMultiple) return;
    setZoom(1);
    setIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [hasMultiple, images.length]);

  const goNext = useCallback(() => {
    if (!hasMultiple) return;
    setZoom(1);
    setIndex((prev) => (prev + 1) % images.length);
  }, [hasMultiple, images.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, goPrev, goNext]);

  const handleDownload = async () => {
    if (!current?.src) return;
    try {
      const resp = await fetch(current.src);
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = current.fileName || current.title || `image-${index + 1}.jpg`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.open(current.src, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Typography variant="h6" noWrap sx={{ fontWeight: 700 }}>
            {title || current?.title || mt('sb_slide_viewer', 'نمایشگر تصاویر', 'Image Slide Viewer')}
          </Typography>
          {images.length > 0 && (
            <Chip size="small" color="primary" variant="outlined" label={`${index + 1} / ${images.length}`} />
          )}
        </Stack>
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
          <Tooltip title={mt('cr_zoom_out', 'کوچک‌نمایی', 'Zoom Out')}>
            <IconButton size="small" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}>
              <ZoomOutRoundedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title={mt('cr_reset_zoom', 'اندازه اصلی', 'Reset Zoom')}>
            <IconButton size="small" onClick={() => setZoom(1)}>
              <RestartAltRoundedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title={mt('cr_zoom_in', 'بزرگنمایی', 'Zoom In')}>
            <IconButton size="small" onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}>
              <ZoomInRoundedIcon />
            </IconButton>
          </Tooltip>
          <IconButton size="small" onClick={onClose}>
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent dividers sx={{ bgcolor: 'rgba(2, 6, 23, 0.9)', p: 2 }}>
        {!current ? (
          <Typography color="text.secondary" align="center" sx={{ py: 6 }}>
            {mt('no_records', 'تصویری موجود نیست.', 'No image available.')}
          </Typography>
        ) : (
          <Stack spacing={2}>
            <Box
              sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: { xs: 280, md: 460 },
                overflow: 'auto',
                borderRadius: 2,
              }}
            >
              {hasMultiple && (
                <IconButton
                  onClick={goPrev}
                  sx={{
                    position: 'sticky',
                    left: 8,
                    zIndex: 2,
                    bgcolor: 'rgba(15,23,42,0.75)',
                    color: '#fff',
                    '&:hover': { bgcolor: 'rgba(30,41,59,0.95)' },
                  }}
                >
                  <ChevronLeftRoundedIcon />
                </IconButton>
              )}

              <Box
                component="img"
                src={current.src}
                alt={current.title || 'preview'}
                sx={{
                  maxHeight: zoom === 1 ? '65vh' : 'none',
                  maxWidth: zoom === 1 ? '100%' : 'none',
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.2s ease',
                  borderRadius: 1.5,
                  objectFit: 'contain',
                }}
              />

              {hasMultiple && (
                <IconButton
                  onClick={goNext}
                  sx={{
                    position: 'sticky',
                    right: 8,
                    zIndex: 2,
                    bgcolor: 'rgba(15,23,42,0.75)',
                    color: '#fff',
                    '&:hover': { bgcolor: 'rgba(30,41,59,0.95)' },
                  }}
                >
                  <ChevronRightRoundedIcon />
                </IconButton>
              )}
            </Box>

            {current.subtitle && (
              <Typography variant="caption" sx={{ color: 'rgba(226,232,240,0.9)', textAlign: 'center' }}>
                {current.subtitle}
              </Typography>
            )}

            {hasMultiple && (
              <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', py: 0.5, justifyContent: 'center' }}>
                {images.map((img, i) => (
                  <Box
                    key={img.id ?? i}
                    component="img"
                    src={img.src}
                    alt={img.title || `thumb-${i}`}
                    onClick={() => {
                      setIndex(i);
                      setZoom(1);
                    }}
                    sx={{
                      width: 64,
                      height: 48,
                      objectFit: 'cover',
                      borderRadius: 1,
                      cursor: 'pointer',
                      border: i === index ? '2px solid #60a5fa' : '2px solid transparent',
                      opacity: i === index ? 1 : 0.65,
                      transition: 'all 0.15s ease',
                      '&:hover': { opacity: 1 },
                    }}
                  />
                ))}
              </Stack>
            )}
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'space-between', px: 2 }}>
        <Button startIcon={<DownloadRoundedIcon />} variant="contained" onClick={handleDownload} disabled={!current?.src}>
          {mt('cr_download_image', 'ذخیره / دانلود تصویر', 'Save / Download Image')}
        </Button>
        <Button onClick={onClose}>{mt('common_cancel', 'بستن', 'Close')}</Button>
      </DialogActions>
    </Dialog>
  );
};

export default SayyehBanImageSlideModal;
