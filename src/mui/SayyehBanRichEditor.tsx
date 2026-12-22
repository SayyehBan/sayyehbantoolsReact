import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  Tooltip,
  Typography,
} from '@mui/material';
import FormatBoldRoundedIcon from '@mui/icons-material/FormatBoldRounded';
import FormatItalicRoundedIcon from '@mui/icons-material/FormatItalicRounded';
import FormatUnderlinedRoundedIcon from '@mui/icons-material/FormatUnderlinedRounded';
import FormatListBulletedRoundedIcon from '@mui/icons-material/FormatListBulletedRounded';
import FormatListNumberedRoundedIcon from '@mui/icons-material/FormatListNumberedRounded';
import FormatQuoteRoundedIcon from '@mui/icons-material/FormatQuoteRounded';
import FormatAlignRightRoundedIcon from '@mui/icons-material/FormatAlignRightRounded';
import FormatAlignCenterRoundedIcon from '@mui/icons-material/FormatAlignCenterRounded';
import FormatAlignLeftRoundedIcon from '@mui/icons-material/FormatAlignLeftRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import CodeRoundedIcon from '@mui/icons-material/CodeRounded';
import AddPhotoAlternateRoundedIcon from '@mui/icons-material/AddPhotoAlternateRounded';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import FormatClearRoundedIcon from '@mui/icons-material/FormatClearRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { useMuiTranslator } from './muiI18n';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { SayyehBanPagination } from './SayyehBanPagination';
import { PaperShredder } from '../components/animations/PaperShredder';

export interface RichEditorMediaItem {
  mediaId?: number | string;
  id?: number | string;
  streamId?: string;
  fileTableStreamId?: string;
  originalFileName?: string;
  title?: string;
  altText?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  imageUrl: string;
  isUsed?: boolean;
}

export interface RichEditorUploadResult {
  imageUrl: string;
  altText?: string;
  title?: string;
  isDuplicate?: boolean;
  message?: string;
}

export interface RichEditorMediaPageResult {
  items: RichEditorMediaItem[];
  totalCount: number;
}

export interface SayyehBanRichEditorProps {
  label?: string;
  value: string;
  onChange: (nextHtml: string) => void;
  languageCode?: string;
  dir?: 'rtl' | 'ltr' | 'auto';
  maxLength?: number;
  minHeight?: number;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  /** Upload a new image file; backend deduplicates via SHA-256 and returns its public stream URL */
  onUploadImage?: (file: File) => Promise<RichEditorUploadResult>;
  /** Fetch existing media library items so images can be reused without re-uploading */
  onFetchMediaLibrary?: (params: {
    search?: string;
    pageNumber: number;
    pageSize: number;
  }) => Promise<RichEditorMediaPageResult>;
  /** Accept attribute for image upload input */
  acceptImageTypes?: string;
  /** Optional handler to permanently delete an unused media item */
  onDeleteMediaItem?: (item: RichEditorMediaItem) => Promise<boolean | void>;
}

function escapeHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export const SayyehBanRichEditor: React.FC<SayyehBanRichEditorProps> = ({
  label,
  value,
  onChange,
  languageCode = 'fa',
  dir = 'auto',
  maxLength = 8000,
  minHeight = 200,
  placeholder,
  disabled = false,
  error = false,
  helperText,
  onUploadImage,
  onFetchMediaLibrary,
  acceptImageTypes = 'image/png,image/jpeg,image/webp,image/gif',
  onDeleteMediaItem,
}) => {
  const normalizedLang = normalizeLanguageCode(languageCode, 'fa');
  const { mt } = useMuiTranslator(normalizedLang, normalizedLang === 'fa' ? 'rtl' : 'ltr');
  const resolvedDir = dir === 'auto' ? (normalizedLang === 'fa' || normalizedLang === 'ar' || normalizedLang === 'ur' ? 'rtl' : 'ltr') : dir;

  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastHtmlRef = useRef<string | null>(null);

  const [sourceMode, setSourceMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Link dialog state
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('');

  // Media gallery modal state
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [gallerySearch, setGallerySearch] = useState('');
  const [galleryPage, setGalleryPage] = useState(0);
  const [galleryPageSize, setGalleryPageSize] = useState(12);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryItems, setGalleryItems] = useState<RichEditorMediaItem[]>([]);
  const [galleryTotal, setGalleryTotal] = useState(0);
  const [shreddingMediaKey, setShreddingMediaKey] = useState<string | null>(null);

  // Sync incoming value when changed externally or when returning from HTML source mode
  useEffect(() => {
    if (sourceMode) {
      lastHtmlRef.current = null;
      return;
    }
    const el = editorRef.current;
    if (!el) return;
    const incoming = value || '';
    if (lastHtmlRef.current === null || (incoming !== lastHtmlRef.current && el.innerHTML !== incoming)) {
      if (el.innerHTML !== incoming) {
        el.innerHTML = incoming;
      }
      lastHtmlRef.current = incoming;
    }
  }, [value, sourceMode]);

  const currentLength = (value || '').length;
  const isOverLimit = maxLength > 0 && currentLength > maxLength;

  const commitEditorHtml = () => {
    const el = editorRef.current;
    if (!el) return;
    let html = el.innerHTML;
    if (html === '<br>' || html === '<div><br></div>') {
      html = '';
    }
    if (maxLength > 0 && html.length > maxLength) {
      html = html.slice(0, maxLength);
      el.innerHTML = html;
    }
    lastHtmlRef.current = html;
    onChange(html);
  };

  const execCommand = (command: string, commandValue?: string) => {
    if (disabled || sourceMode) return;
    const el = editorRef.current;
    if (el) el.focus();
    try {
      document.execCommand(command, false, commandValue);
    } catch {
      // ignore unsupported execCommand
    }
    commitEditorHtml();
  };

  const insertHtmlAtCursor = (snippet: string) => {
    if (sourceMode) {
      const next = `${value || ''}${snippet}`;
      onChange(maxLength > 0 ? next.slice(0, maxLength) : next);
      return;
    }
    const el = editorRef.current;
    if (!el) {
      const next = `${value || ''}${snippet}`;
      onChange(maxLength > 0 ? next.slice(0, maxLength) : next);
      return;
    }
    el.focus();
    try {
      const inserted = document.execCommand('insertHTML', false, snippet);
      if (!inserted) {
        el.innerHTML = `${el.innerHTML}${snippet}`;
      }
    } catch {
      el.innerHTML = `${el.innerHTML}${snippet}`;
    }
    commitEditorHtml();
  };

  const handleInsertImage = (imgUrl: string, altText?: string) => {
    const safeUrl = escapeHtmlAttr(imgUrl);
    const safeAlt = escapeHtmlAttr(altText || 'image');
    const html = `<img src="${safeUrl}" alt="${safeAlt}" style="max-width:100%;height:auto;border-radius:8px;margin:8px 0;" />`;
    insertHtmlAtCursor(html);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadImage) return;
    setUploadError(null);
    setUploadNotice(null);
    setUploading(true);
    try {
      const result = await onUploadImage(file);
      if (result?.imageUrl) {
        handleInsertImage(result.imageUrl, result.altText || file.name);
        if (result.isDuplicate) {
          setUploadNotice(
            mt(
              'rich_editor_image_reused',
              'تصویر مشابه قبلاً در مخزن وجود داشت و بدون تکرار درج شد.',
              'Matching image already existed in library and was reused without duplication.'
            )
          );
        } else {
          setUploadNotice(
            mt(
              'rich_editor_image_uploaded',
              'تصویر با موفقیت آپلود و در متن درج شد.',
              'Image uploaded and inserted into content.'
            )
          );
        }
      }
    } catch (err: any) {
      setUploadError(
        err?.message ||
          mt('rich_editor_image_upload_failed', 'خطا در آپلود تصویر.', 'Image upload failed.')
      );
    } finally {
      setUploading(false);
    }
  };

  const loadGallery = async (pageIdx = galleryPage, pageSz = galleryPageSize, q = gallerySearch) => {
    if (!onFetchMediaLibrary) return;
    setGalleryLoading(true);
    try {
      const res = await onFetchMediaLibrary({
        search: q.trim() || undefined,
        pageNumber: pageIdx + 1,
        pageSize: pageSz,
      });
      setGalleryItems(Array.isArray(res?.items) ? res.items : []);
      setGalleryTotal(Number(res?.totalCount || 0));
    } catch {
      setGalleryItems([]);
      setGalleryTotal(0);
    } finally {
      setGalleryLoading(false);
    }
  };

  useEffect(() => {
    if (galleryOpen && onFetchMediaLibrary) {
      loadGallery(galleryPage, galleryPageSize, gallerySearch);
    }
  }, [galleryOpen, galleryPage, galleryPageSize]);

  const handleOpenLinkDialog = () => {
    const sel = typeof window !== 'undefined' ? window.getSelection()?.toString() || '' : '';
    setLinkText(sel);
    setLinkUrl('https://');
    setLinkDialogOpen(true);
  };

  const handleConfirmLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) return;
    const safeHref = escapeHtmlAttr(trimmed);
    const labelText = escapeHtmlAttr(linkText.trim() || trimmed);
    insertHtmlAtCursor(`<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${labelText}</a>`);
    setLinkDialogOpen(false);
  };

  const charColor = useMemo(() => {
    if (isOverLimit) return 'error.main';
    if (maxLength > 0 && currentLength > maxLength * 0.9) return 'warning.main';
    return 'text.secondary';
  }, [isOverLimit, maxLength, currentLength]);

  return (
    <Box sx={{ width: '100%' }}>
      {label && (
        <Typography variant="subtitle2" sx={{ mb: 0.75, fontWeight: 600 }}>
          {label}
        </Typography>
      )}

      <Paper
        variant="outlined"
        sx={{
          borderColor: error || isOverLimit ? 'error.main' : 'divider',
          borderRadius: 1.5,
          overflow: 'hidden',
          bgcolor: 'background.paper',
        }}
      >
        {/* Formatting Toolbar */}
        <Stack
          direction="row"
          spacing={0.25}
          sx={{
            px: 1,
            py: 0.75,
            borderBottom: '1px solid',
            borderColor: 'divider',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 0.5,
            bgcolor: 'action.hover',
          }}
        >
          <Tooltip title={mt('rich_editor_bold', 'ضخیم (Bold)', 'Bold')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('bold')}>
                <FormatBoldRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_italic', 'مورب (Italic)', 'Italic')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('italic')}>
                <FormatItalicRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_underline', 'زیرخط (Underline)', 'Underline')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('underline')}>
                <FormatUnderlinedRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          <Button
            size="small"
            variant="text"
            disabled={disabled || sourceMode}
            onClick={() => execCommand('formatBlock', '<h2>')}
            sx={{ minWidth: 32, px: 0.75, fontWeight: 700 }}
          >
            H2
          </Button>
          <Button
            size="small"
            variant="text"
            disabled={disabled || sourceMode}
            onClick={() => execCommand('formatBlock', '<h3>')}
            sx={{ minWidth: 32, px: 0.75, fontWeight: 700 }}
          >
            H3
          </Button>
          <Button
            size="small"
            variant="text"
            disabled={disabled || sourceMode}
            onClick={() => execCommand('formatBlock', '<p>')}
            sx={{ minWidth: 28, px: 0.75 }}
          >
            P
          </Button>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          <Tooltip title={mt('rich_editor_bullet_list', 'فهرست نقطه‌ای', 'Bullet List')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('insertUnorderedList')}>
                <FormatListBulletedRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_numbered_list', 'فهرست شماره‌دار', 'Numbered List')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('insertOrderedList')}>
                <FormatListNumberedRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_blockquote', 'نقل‌قول / بیت برجسته', 'Blockquote')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('formatBlock', '<blockquote>')}>
                <FormatQuoteRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          <Tooltip title={mt('rich_editor_align_right', 'چینش راست', 'Align Right')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('justifyRight')}>
                <FormatAlignRightRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_align_center', 'چینش وسط', 'Align Center')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('justifyCenter')}>
                <FormatAlignCenterRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_align_left', 'چینش چپ', 'Align Left')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('justifyLeft')}>
                <FormatAlignLeftRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          <Tooltip title={mt('rich_editor_insert_link', 'افزودن پیوند (Link)', 'Insert Link')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={handleOpenLinkDialog}>
                <LinkRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_clear_format', 'پاک‌کردن قالب‌بندی', 'Clear Formatting')}>
            <span>
              <IconButton size="small" disabled={disabled || sourceMode} onClick={() => execCommand('removeFormat')}>
                <FormatClearRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          {onUploadImage && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept={acceptImageTypes}
                hidden
                onChange={handleFileChange}
              />
              <Button
                size="small"
                variant="outlined"
                disabled={disabled || uploading}
                startIcon={uploading ? <CircularProgress size={14} /> : <AddPhotoAlternateRoundedIcon fontSize="small" />}
                onClick={() => fileInputRef.current?.click()}
                sx={{ ml: 0.5 }}
              >
                {mt('rich_editor_upload_image', 'افزودن تصویر', 'Upload Image')}
              </Button>
            </>
          )}

          {onFetchMediaLibrary && (
            <Button
              size="small"
              variant="outlined"
              color="secondary"
              disabled={disabled}
              startIcon={<PhotoLibraryRoundedIcon fontSize="small" />}
              onClick={() => {
                setGalleryPage(0);
                setGalleryOpen(true);
              }}
            >
              {mt('rich_editor_browse_media', 'انتخاب از گالری', 'Media Library')}
            </Button>
          )}

          <Box sx={{ flexGrow: 1 }} />

          <Tooltip title={mt('rich_editor_html_source', 'نمایش و ویرایش کد HTML', 'Toggle HTML Source')}>
            <ToggleButton
              size="small"
              value="html"
              selected={sourceMode}
              disabled={disabled}
              onChange={() => setSourceMode((prev) => !prev)}
              sx={{ px: 1, py: 0.25 }}
            >
              <CodeRoundedIcon fontSize="small" />
            </ToggleButton>
          </Tooltip>
        </Stack>

        {uploadNotice && (
          <Alert severity="success" onClose={() => setUploadNotice(null)} sx={{ borderRadius: 0 }}>
            {uploadNotice}
          </Alert>
        )}
        {uploadError && (
          <Alert severity="error" onClose={() => setUploadError(null)} sx={{ borderRadius: 0 }}>
            {uploadError}
          </Alert>
        )}

        {/* Editor Body */}
        {sourceMode ? (
          <TextField
            fullWidth
            multiline
            minRows={8}
            disabled={disabled}
            value={value || ''}
            onChange={(e) => {
              const next = e.target.value;
              onChange(maxLength > 0 ? next.slice(0, maxLength) : next);
            }}
            sx={{
              '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
              '& textarea': {
                fontFamily: 'monospace',
                fontSize: 13,
                direction: 'ltr',
                textAlign: 'left',
                resize: 'vertical',
                minHeight: minHeight,
              },
            }}
          />
        ) : (
          <Box
            ref={editorRef}
            contentEditable={!disabled}
            suppressContentEditableWarning
            onInput={commitEditorHtml}
            onBlur={commitEditorHtml}
            data-placeholder={placeholder || ''}
            dir={resolvedDir}
            sx={{
              minHeight,
              maxHeight: 560,
              overflowY: 'auto',
              resize: 'vertical',
              p: 2,
              outline: 'none',
              direction: resolvedDir,
              textAlign: resolvedDir === 'rtl' ? 'right' : 'left',
              lineHeight: 1.85,
              fontSize: 15,
              '& blockquote': {
                borderInlineStart: '3px solid',
                borderColor: 'primary.main',
                pl: 2,
                pr: 2,
                py: 0.5,
                my: 1,
                bgcolor: 'action.hover',
                borderRadius: 1,
              },
              '& img': {
                maxWidth: '100%',
                height: 'auto',
                borderRadius: 1,
              },
              '&:empty:before': {
                content: 'attr(data-placeholder)',
                color: 'text.disabled',
                pointerEvents: 'none',
              },
            }}
          />
        )}

        {/* Footer Counter & Helper */}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            px: 1.5,
            py: 0.5,
            borderTop: '1px solid',
            borderColor: 'divider',
            justifyContent: 'space-between',
            alignItems: 'center',
            bgcolor: 'action.hover',
          }}
        >
          <Typography variant="caption" color={error ? 'error' : 'text.secondary'}>
            {helperText ||
              mt(
                'rich_editor_hint',
                'پشتیبانی از تگ‌های HTML، تصویر و تغییر ارتفاع کادر از گوشه پایین',
                'Supports HTML formatting, images, and vertical resizing from the bottom corner'
              )}
          </Typography>
          <Typography variant="caption" sx={{ color: charColor, fontWeight: 600 }}>
            {maxLength > 0 ? `${currentLength} / ${maxLength}` : `${currentLength}`}
          </Typography>
        </Stack>
      </Paper>

      {/* Link Modal */}
      <Dialog open={linkDialogOpen} onClose={() => setLinkDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{mt('rich_editor_insert_link', 'افزودن پیوند (Link)', 'Insert Link')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              fullWidth
              size="small"
              label={mt('rich_editor_link_text', 'متن نمایشی پیوند', 'Display Text')}
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
            />
            <TextField
              fullWidth
              size="small"
              label="URL"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              slotProps={{ htmlInput: { dir: 'ltr' } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLinkDialogOpen(false)}>
            {mt('common_cancel', 'انصراف', 'Cancel')}
          </Button>
          <Button variant="contained" onClick={handleConfirmLink}>
            {mt('rich_editor_insert', 'درج', 'Insert')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Media Library Modal */}
      <Dialog open={galleryOpen} onClose={() => setGalleryOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{mt('rich_editor_media_library_title', 'گالری تصاویر آپلودشده (بدون تکرار)', 'Uploaded Media Library')}</span>
          <IconButton size="small" onClick={() => setGalleryOpen(false)}>
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1}>
              <TextField
                fullWidth
                size="small"
                placeholder={mt('rich_editor_media_search', 'جستجوی نام فایل یا عنوان تصویر...', 'Search media filename or title...')}
                value={gallerySearch}
                onChange={(e) => setGallerySearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setGalleryPage(0);
                    loadGallery(0, galleryPageSize, gallerySearch);
                  }
                }}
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
              <Button
                variant="outlined"
                onClick={() => {
                  setGalleryPage(0);
                  loadGallery(0, galleryPageSize, gallerySearch);
                }}
              >
                {mt('common_search', 'جستجو', 'Search')}
              </Button>
            </Stack>

            {galleryLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                <CircularProgress />
              </Box>
            ) : galleryItems.length === 0 ? (
              <Alert severity="info">
                {mt('rich_editor_media_empty', 'تصویری در گالری یافت نشد.', 'No media items found.')}
              </Alert>
            ) : (
              <Grid container spacing={1.5}>
                {galleryItems.map((item, idx) => {
                  const itemKey = String(item.mediaId || item.id || item.streamId || idx);
                  const isShredding = shreddingMediaKey === itemKey;
                  const isUsed = Boolean(item.isUsed);
                  return (
                    <Grid key={itemKey} size={{ xs: 6, sm: 4, md: 3 }}>
                      <PaperShredder shredding={isShredding}>
                        <Card variant="outlined" sx={{ height: '100%', position: 'relative' }}>
                          {onDeleteMediaItem && (
                            <Tooltip
                              title={
                                isUsed
                                  ? mt('rich_editor_media_in_use', 'در حال استفاده - قابل حذف نیست', 'In use - cannot delete')
                                  : mt('rich_editor_media_delete_unused', 'حذف تصویر استفاده‌نشده', 'Delete unused image')
                              }
                            >
                              <span
                                style={{
                                  position: 'absolute',
                                  top: 6,
                                  left: 6,
                                  zIndex: 2,
                                }}
                              >
                                <IconButton
                                  size="small"
                                  color={isUsed ? 'default' : 'error'}
                                  disabled={isUsed || isShredding}
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    setShreddingMediaKey(itemKey);
                                    try {
                                      const deleted = await onDeleteMediaItem(item);
                                      if (deleted !== false) {
                                        setTimeout(() => {
                                          setGalleryItems((prev) =>
                                            prev.filter((g, gIdx) => String(g.mediaId || g.id || g.streamId || gIdx) !== itemKey)
                                          );
                                          setGalleryTotal((prev) => Math.max(0, prev - 1));
                                          setShreddingMediaKey(null);
                                        }, 550);
                                        return;
                                      }
                                    } catch {
                                      // Handled by caller
                                    }
                                    setShreddingMediaKey(null);
                                  }}
                                  sx={{
                                    bgcolor: 'rgba(15, 23, 42, 0.72)',
                                    backdropFilter: 'blur(4px)',
                                    '&:hover': { bgcolor: 'rgba(220, 38, 38, 0.85)', color: '#fff' },
                                  }}
                                >
                                  <DeleteOutlineRoundedIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                          <CardActionArea
                            onClick={() => {
                              handleInsertImage(item.imageUrl, item.altText || item.title || item.originalFileName);
                              setGalleryOpen(false);
                            }}
                            sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                          >
                            <CardMedia
                              component="img"
                              height={120}
                              image={item.imageUrl}
                              alt={item.altText || item.originalFileName || 'media'}
                              sx={{ objectFit: 'cover', bgcolor: 'action.hover' }}
                            />
                            <CardContent sx={{ p: 1, flexGrow: 1 }}>
                              <Typography variant="caption" noWrap sx={{ display: 'block', fontWeight: 600 }}>
                                {item.title || item.originalFileName || `#${item.mediaId || idx + 1}`}
                              </Typography>
                              <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap', gap: 0.5 }}>
                                {item.fileSizeBytes ? (
                                  <Chip
                                    size="small"
                                    label={`${Math.max(1, Math.round(item.fileSizeBytes / 1024))} KB`}
                                    sx={{ height: 18, fontSize: 10 }}
                                  />
                                ) : null}
                                {isUsed && (
                                  <Chip
                                    size="small"
                                    color="info"
                                    label={mt('rich_editor_media_in_use_badge', 'استفاده‌شده', 'In use')}
                                    sx={{ height: 18, fontSize: 10 }}
                                  />
                                )}
                              </Stack>
                            </CardContent>
                          </CardActionArea>
                        </Card>
                      </PaperShredder>
                    </Grid>
                  );
                })}
              </Grid>
            )}

            {galleryTotal > 0 && (
              <SayyehBanPagination
                totalCount={galleryTotal}
                page={galleryPage}
                pageSize={galleryPageSize}
                pageSizeOptions={[12, 24, 48]}
                onPageChange={(p) => setGalleryPage(p)}
                onPageSizeChange={(sz) => {
                  setGalleryPageSize(sz);
                  setGalleryPage(0);
                }}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGalleryOpen(false)}>
            {mt('common_close', 'بستن', 'Close')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
