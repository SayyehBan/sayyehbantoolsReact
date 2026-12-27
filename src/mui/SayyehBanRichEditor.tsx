import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Paper,
  Popover,
  Select,
  Slider,
  Stack,
  TextField,
  ToggleButton,
  Tooltip,
  Typography,
} from '@mui/material';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import RedoRoundedIcon from '@mui/icons-material/RedoRounded';
import FormatBoldRoundedIcon from '@mui/icons-material/FormatBoldRounded';
import FormatItalicRoundedIcon from '@mui/icons-material/FormatItalicRounded';
import FormatUnderlinedRoundedIcon from '@mui/icons-material/FormatUnderlinedRounded';
import StrikethroughSRoundedIcon from '@mui/icons-material/StrikethroughSRounded';
import SubscriptRoundedIcon from '@mui/icons-material/SubscriptRounded';
import SuperscriptRoundedIcon from '@mui/icons-material/SuperscriptRounded';
import FormatListBulletedRoundedIcon from '@mui/icons-material/FormatListBulletedRounded';
import FormatListNumberedRoundedIcon from '@mui/icons-material/FormatListNumberedRounded';
import FormatIndentIncreaseRoundedIcon from '@mui/icons-material/FormatIndentIncreaseRounded';
import FormatIndentDecreaseRoundedIcon from '@mui/icons-material/FormatIndentDecreaseRounded';
import FormatQuoteRoundedIcon from '@mui/icons-material/FormatQuoteRounded';
import FormatAlignRightRoundedIcon from '@mui/icons-material/FormatAlignRightRounded';
import FormatAlignCenterRoundedIcon from '@mui/icons-material/FormatAlignCenterRounded';
import FormatAlignLeftRoundedIcon from '@mui/icons-material/FormatAlignLeftRounded';
import FormatAlignJustifyRoundedIcon from '@mui/icons-material/FormatAlignJustifyRounded';
import FormatTextdirectionRToLRoundedIcon from '@mui/icons-material/FormatTextdirectionRToLRounded';
import FormatTextdirectionLToRRoundedIcon from '@mui/icons-material/FormatTextdirectionLToRRounded';
import FormatColorTextRoundedIcon from '@mui/icons-material/FormatColorTextRounded';
import FormatColorFillRoundedIcon from '@mui/icons-material/FormatColorFillRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import LinkOffRoundedIcon from '@mui/icons-material/LinkOffRounded';
import HorizontalRuleRoundedIcon from '@mui/icons-material/HorizontalRuleRounded';
import TableChartRoundedIcon from '@mui/icons-material/TableChartRounded';
import DataObjectRoundedIcon from '@mui/icons-material/DataObjectRounded';
import CodeRoundedIcon from '@mui/icons-material/CodeRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import FullscreenRoundedIcon from '@mui/icons-material/FullscreenRounded';
import FullscreenExitRoundedIcon from '@mui/icons-material/FullscreenExitRounded';
import AddPhotoAlternateRoundedIcon from '@mui/icons-material/AddPhotoAlternateRounded';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import FormatClearRoundedIcon from '@mui/icons-material/FormatClearRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import PrintRoundedIcon from '@mui/icons-material/PrintRounded';
import ImageRoundedIcon from '@mui/icons-material/ImageRounded';
import VideoLibraryRoundedIcon from '@mui/icons-material/VideoLibraryRounded';
import SentimentSatisfiedAltRoundedIcon from '@mui/icons-material/SentimentSatisfiedAltRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import AspectRatioRoundedIcon from '@mui/icons-material/AspectRatioRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import { useMuiTranslator } from './muiI18n';
import { normalizeLanguageCode } from '../languages/validateLanguage';
import { getLanguageDirection } from '../languages/supportedLanguages';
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

const TEXT_COLOR_PALETTE = [
  '#0f172a',
  '#334155',
  '#64748b',
  '#dc2626',
  '#ea580c',
  '#d97706',
  '#16a34a',
  '#0d9488',
  '#0284c7',
  '#2563eb',
  '#4f46e5',
  '#7c3aed',
  '#c026d3',
  '#e11d48',
  '#ffffff',
];

const HIGHLIGHT_COLOR_PALETTE = [
  '#fef08a',
  '#fde68a',
  '#fed7aa',
  '#fecaca',
  '#bbf7d0',
  '#a7f3d0',
  '#bae6fd',
  '#c7d2fe',
  '#e9d5ff',
  '#fbcfe8',
  '#e2e8f0',
  '#1e293b',
];

const EMOJI_GROUPS: { labelFa: string; labelEn: string; items: string[] }[] = [
  {
    labelFa: 'پرکاربرد',
    labelEn: 'Common',
    items: ['😀', '😊', '😍', '🙏', '👍', '👏', '❤️', '🌟', '🔥', '✅', '⚠️', '📌', '🎉', '💡', '🔎', '📝'],
  },
  {
    labelFa: 'فرهنگی و رسمی',
    labelEn: 'Culture & Docs',
    items: ['🏛️', '📜', '📖', '✒️', '📅', '🗺️', '📍', '🧭', '⚖️', '🛡️', '👑', '🪪', '📸', '🎬', '🎵', '🏷️'],
  },
];

const IMAGE_WIDTH_PRESETS = ['25%', '50%', '75%', '100%', '150px', '300px', '480px'];

const FONT_SIZE_OPTIONS = ['12px', '14px', '15px', '16px', '18px', '20px', '24px', '28px', '32px'];

const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'PRE', 'TD', 'TH']);

function escapeHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function countWordsFromHtml(html: string): number {
  if (!html) return 0;
  const plain = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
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
  const { mt } = useMuiTranslator(normalizedLang, getLanguageDirection(normalizedLang));
  const resolvedDir: 'rtl' | 'ltr' =
    dir === 'auto' ? getLanguageDirection(normalizedLang) : dir;

  const editorRef = useRef<HTMLDivElement | null>(null);
  const bodyWrapperRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastHtmlRef = useRef<string | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const selectedImgRef = useRef<HTMLImageElement | null>(null);

  const [activeDir, setActiveDir] = useState<'rtl' | 'ltr'>(resolvedDir);
  const [sourceMode, setSourceMode] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [blockType, setBlockType] = useState<string>('p');
  const [fontSize, setFontSize] = useState<string>('15px');

  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // TinyMCE-style top menu bar anchor
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);

  // Color & Emoji popovers
  const [textColorAnchor, setTextColorAnchor] = useState<HTMLElement | null>(null);
  const [bgColorAnchor, setBgColorAnchor] = useState<HTMLElement | null>(null);
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null);

  // Image URL / Media Embed dialogs
  const [imageUrlDialogOpen, setImageUrlDialogOpen] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('https://');
  const [imageAltInput, setImageAltInput] = useState('');
  const [imageWidthInput, setImageWidthInput] = useState('320px');

  const [mediaDialogOpen, setMediaDialogOpen] = useState(false);
  const [mediaUrlInput, setMediaUrlInput] = useState('https://');
  const [mediaWidthInput, setMediaWidthInput] = useState('100%');
  const [mediaHeightInput, setMediaHeightInput] = useState('320px');

  // Selected image resize state
  const [imgOverlayRect, setImgOverlayRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    naturalWidth: number;
    naturalHeight: number;
    alt: string;
    align: 'none' | 'left' | 'center' | 'right';
  } | null>(null);
  const [keepAspectRatio, setKeepAspectRatio] = useState(true);
  const [customImgW, setCustomImgW] = useState<string>('');
  const [customImgH, setCustomImgH] = useState<string>('');
  const [customImgAlt, setCustomImgAlt] = useState<string>('');

  // Link dialog state
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('');
  const [linkNewTab, setLinkNewTab] = useState(true);

  // Table dialog state
  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableHeader, setTableHeader] = useState(true);

  // Media gallery modal state
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [gallerySearch, setGallerySearch] = useState('');
  const [galleryPage, setGalleryPage] = useState(0);
  const [galleryPageSize, setGalleryPageSize] = useState(12);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryItems, setGalleryItems] = useState<RichEditorMediaItem[]>([]);
  const [galleryTotal, setGalleryTotal] = useState(0);
  const [shreddingMediaKey, setShreddingMediaKey] = useState<string | null>(null);

  useEffect(() => {
    setActiveDir(resolvedDir);
  }, [resolvedDir]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  // Sync incoming value when changed externally or when returning from HTML source / preview mode
  useEffect(() => {
    if (sourceMode || previewMode) {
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
  }, [value, sourceMode, previewMode]);

  const currentLength = (value || '').length;
  const wordCount = useMemo(() => countWordsFromHtml(value || ''), [value]);
  const isOverLimit = maxLength > 0 && currentLength > maxLength;
  const isVisualEditing = !disabled && !sourceMode && !previewMode;

  const saveSelection = () => {
    if (typeof window === 'undefined') return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    if (typeof window === 'undefined' || !savedRangeRef.current) return;
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    sel.addRange(savedRangeRef.current);
  };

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
    if (!isVisualEditing) return;
    const el = editorRef.current;
    if (el) el.focus();
    restoreSelection();
    try {
      document.execCommand(command, false, commandValue);
    } catch {
      // ignore unsupported execCommand
    }
    commitEditorHtml();
  };

  const insertHtmlAtCursor = (snippet: string) => {
    if (sourceMode || previewMode) {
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
    restoreSelection();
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

  const handleSetDirection = (nextDir: 'rtl' | 'ltr') => {
    setActiveDir(nextDir);
    if (!isVisualEditing) return;
    const el = editorRef.current;
    if (!el) return;

    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (el.contains(range.commonAncestorContainer)) {
        let node: Node | null = range.commonAncestorContainer;
        while (node && node !== el) {
          if (node instanceof HTMLElement && BLOCK_TAGS.has(node.tagName)) {
            node.setAttribute('dir', nextDir);
            node.style.textAlign = nextDir === 'rtl' ? 'right' : 'left';
            commitEditorHtml();
            return;
          }
          node = node.parentNode;
        }
        // Selection is directly inside editor root with text; wrap in a paragraph with dir if non-empty
        if (!range.collapsed) {
          const selectedText = range.toString();
          if (selectedText) {
            insertHtmlAtCursor(
              `<p dir="${nextDir}" style="text-align:${nextDir === 'rtl' ? 'right' : 'left'};">${escapeHtmlText(selectedText)}</p>`
            );
            return;
          }
        }
      }
    }
    el.focus();
  };

  const handleBlockChange = (tag: string) => {
    setBlockType(tag);
    execCommand('formatBlock', `<${tag}>`);
  };

  const handleFontSizeChange = (sizePx: string) => {
    setFontSize(sizePx);
    if (!isVisualEditing) return;
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    restoreSelection();
    try {
      document.execCommand('fontSize', false, '7');
      const fonts = el.querySelectorAll('font[size="7"]');
      fonts.forEach((fontEl) => {
        const span = document.createElement('span');
        span.style.fontSize = sizePx;
        span.innerHTML = fontEl.innerHTML;
        fontEl.replaceWith(span);
      });
    } catch {
      // ignore
    }
    commitEditorHtml();
  };

  const handleInlineCode = () => {
    if (!isVisualEditing) return;
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    const text = sel?.toString() || '';
    if (!text) return;
    insertHtmlAtCursor(
      `<code style="font-family:monospace;padding:2px 6px;border-radius:4px;background:rgba(148,163,184,0.2);">${escapeHtmlText(text)}</code>`
    );
  };

  const handleInsertImage = (imgUrl: string, altText?: string, widthStyle?: string) => {
    const safeUrl = escapeHtmlAttr(imgUrl);
    const safeAlt = escapeHtmlAttr(altText || 'image');
    const wRule = widthStyle && widthStyle.trim() ? `width:${escapeHtmlAttr(widthStyle.trim())};` : '';
    const html = `<img src="${safeUrl}" alt="${safeAlt}" style="${wRule}max-width:100%;height:auto;border-radius:8px;margin:8px 0;" />`;
    insertHtmlAtCursor(html);
  };

  const syncSelectedImgOverlay = (img: HTMLImageElement | null) => {
    if (!img || !bodyWrapperRef.current || !editorRef.current || !editorRef.current.contains(img)) {
      selectedImgRef.current = null;
      setImgOverlayRect(null);
      return;
    }
    selectedImgRef.current = img;
    const wrapRect = bodyWrapperRef.current.getBoundingClientRect();
    const imgRect = img.getBoundingClientRect();
    const ml = img.style.marginLeft;
    const mr = img.style.marginRight;
    const disp = img.style.display;
    let align: 'none' | 'left' | 'center' | 'right' = 'none';
    if (disp === 'block' && ml === 'auto' && mr === 'auto') align = 'center';
    else if (disp === 'block' && ml === 'auto' && (mr === '0px' || mr === '0')) align = 'right';
    else if (disp === 'block' && mr === 'auto' && (ml === '0px' || ml === '0')) align = 'left';

    const wPx = Math.max(24, Math.round(imgRect.width));
    const hPx = Math.max(24, Math.round(imgRect.height));
    setCustomImgW(String(wPx));
    setCustomImgH(String(hPx));
    setCustomImgAlt(img.getAttribute('alt') || '');
    setImgOverlayRect({
      top: imgRect.top - wrapRect.top + bodyWrapperRef.current.scrollTop,
      left: imgRect.left - wrapRect.left + bodyWrapperRef.current.scrollLeft,
      width: wPx,
      height: hPx,
      naturalWidth: img.naturalWidth || wPx,
      naturalHeight: img.naturalHeight || hPx,
      alt: img.getAttribute('alt') || '',
      align,
    });
  };

  useEffect(() => {
    if (sourceMode || previewMode || disabled) {
      selectedImgRef.current = null;
      setImgOverlayRect(null);
    }
  }, [sourceMode, previewMode, disabled]);

  const applySelectedImgSize = (widthCss: string, heightCss: string = 'auto') => {
    const img = selectedImgRef.current;
    if (!img) return;
    img.removeAttribute('width');
    img.removeAttribute('height');
    img.style.width = widthCss;
    img.style.height = heightCss;
    img.style.maxWidth = '100%';
    commitEditorHtml();
    requestAnimationFrame(() => syncSelectedImgOverlay(img));
  };

  const applySelectedImgAlign = (align: 'none' | 'left' | 'center' | 'right') => {
    const img = selectedImgRef.current;
    if (!img) return;
    if (align === 'center') {
      img.style.display = 'block';
      img.style.marginLeft = 'auto';
      img.style.marginRight = 'auto';
    } else if (align === 'right') {
      img.style.display = 'block';
      img.style.marginLeft = 'auto';
      img.style.marginRight = '0';
    } else if (align === 'left') {
      img.style.display = 'block';
      img.style.marginLeft = '0';
      img.style.marginRight = 'auto';
    } else {
      img.style.display = 'inline-block';
      img.style.marginLeft = '0';
      img.style.marginRight = '0';
    }
    commitEditorHtml();
    requestAnimationFrame(() => syncSelectedImgOverlay(img));
  };

  const startCornerResize = (e: React.MouseEvent, edgeSign: number) => {
    e.preventDefault();
    e.stopPropagation();
    const img = selectedImgRef.current;
    if (!img) return;
    const startX = e.clientX;
    const startRect = img.getBoundingClientRect();
    const startW = Math.max(40, startRect.width);
    const ratio = (img.naturalHeight || startRect.height || 1) / (img.naturalWidth || startRect.width || 1);

    const onMove = (mv: MouseEvent) => {
      const delta = (mv.clientX - startX) * edgeSign;
      const nextW = Math.max(48, Math.min(1400, Math.round(startW + delta)));
      img.style.width = `${nextW}px`;
      img.style.height = keepAspectRatio ? 'auto' : `${Math.max(36, Math.round(nextW * ratio))}px`;
      img.style.maxWidth = '100%';
      syncSelectedImgOverlay(img);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      commitEditorHtml();
      syncSelectedImgOverlay(img);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handlePrintContent = () => {
    if (typeof window === 'undefined') return;
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) return;
    w.document.write(
      `<!DOCTYPE html><html dir="${activeDir}"><head><meta charset="utf-8"><title>${escapeHtmlText(label || 'Document')}</title><style>body{font-family:Tahoma,Arial,sans-serif;padding:24px;line-height:1.8;}img{max-width:100%;height:auto;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #cbd5e1;padding:6px 10px;}</style></head><body>${value || ''}</body></html>`
    );
    w.document.close();
    w.focus();
    w.print();
  };

  const handleInsertMediaEmbed = () => {
    const raw = mediaUrlInput.trim();
    if (!raw) return;
    const safeW = escapeHtmlAttr(mediaWidthInput.trim() || '100%');
    const safeH = escapeHtmlAttr(mediaHeightInput.trim() || '320px');
    let embedHtml = '';
    const ytMatch = raw.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) {
      const ytUrl = `https://www.youtube.com/embed/${ytMatch[1]}`;
      embedHtml = `<div style="margin:10px 0;"><iframe src="${escapeHtmlAttr(ytUrl)}" style="width:${safeW};height:${safeH};border:none;border-radius:8px;" allowfullscreen></iframe></div><p><br/></p>`;
    } else if (/\.(mp3|wav|ogg|m4a)(\?|$)/i.test(raw)) {
      embedHtml = `<div style="margin:10px 0;"><audio controls src="${escapeHtmlAttr(raw)}" style="width:${safeW};"></audio></div><p><br/></p>`;
    } else {
      embedHtml = `<div style="margin:10px 0;"><video controls src="${escapeHtmlAttr(raw)}" style="width:${safeW};max-height:${safeH};border-radius:8px;"></video></div><p><br/></p>`;
    }
    insertHtmlAtCursor(embedHtml);
    setMediaDialogOpen(false);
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
    saveSelection();
    const sel = typeof window !== 'undefined' ? window.getSelection()?.toString() || '' : '';
    setLinkText(sel);
    setLinkUrl('https://');
    setLinkNewTab(true);
    setLinkDialogOpen(true);
  };

  const handleConfirmLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) return;
    const safeHref = escapeHtmlAttr(trimmed);
    const labelText = escapeHtmlAttr(linkText.trim() || trimmed);
    const targetAttr = linkNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
    insertHtmlAtCursor(`<a href="${safeHref}"${targetAttr}>${labelText}</a>`);
    setLinkDialogOpen(false);
  };

  const handleOpenTableDialog = () => {
    saveSelection();
    setTableRows(3);
    setTableCols(3);
    setTableHeader(true);
    setTableDialogOpen(true);
  };

  const handleConfirmTable = () => {
    const rows = Math.max(1, Math.min(20, Number(tableRows) || 3));
    const cols = Math.max(1, Math.min(12, Number(tableCols) || 3));
    let html = `<table dir="${activeDir}" style="width:100%;border-collapse:collapse;margin:12px 0;">`;
    if (tableHeader) {
      html += '<thead><tr>';
      for (let c = 0; c < cols; c++) {
        html += `<th style="border:1px solid #cbd5e1;padding:6px 10px;background:rgba(148,163,184,0.15);font-weight:700;">${mt('rich_editor_table_col_header', 'ستون', 'Column')} ${c + 1}</th>`;
      }
      html += '</tr></thead>';
    }
    html += '<tbody>';
    const bodyRows = tableHeader ? Math.max(1, rows - 1) : rows;
    for (let r = 0; r < bodyRows; r++) {
      html += '<tr>';
      for (let c = 0; c < cols; c++) {
        html += '<td style="border:1px solid #cbd5e1;padding:6px 10px;">&nbsp;</td>';
      }
      html += '</tr>';
    }
    html += '</tbody></table><p><br/></p>';
    insertHtmlAtCursor(html);
    setTableDialogOpen(false);
  };

  const charColor = useMemo(() => {
    if (isOverLimit) return 'error.main';
    if (maxLength > 0 && currentLength > maxLength * 0.9) return 'warning.main';
    return 'text.secondary';
  }, [isOverLimit, maxLength, currentLength]);

  const richContentSx = {
    p: 2,
    outline: 'none',
    direction: activeDir,
    textAlign: activeDir === 'rtl' ? 'right' : 'left',
    lineHeight: 1.85,
    fontSize: 15,
    '& h1': { fontSize: '1.75rem', fontWeight: 700, my: 1 },
    '& h2': { fontSize: '1.45rem', fontWeight: 700, my: 1 },
    '& h3': { fontSize: '1.2rem', fontWeight: 700, my: 0.75 },
    '& h4': { fontSize: '1.05rem', fontWeight: 700, my: 0.5 },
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
    '& pre': {
      fontFamily: 'monospace',
      fontSize: 13,
      p: 1.5,
      my: 1,
      borderRadius: 1,
      bgcolor: 'action.hover',
      overflowX: 'auto',
      direction: 'ltr',
      textAlign: 'left',
    },
    '& hr': {
      border: 'none',
      borderTop: '1px solid',
      borderColor: 'divider',
      my: 1.5,
    },
    '& table': {
      width: '100%',
      borderCollapse: 'collapse',
      my: 1.5,
    },
    '& th, & td': {
      border: '1px solid',
      borderColor: 'divider',
      p: '6px 10px',
    },
    '& a': {
      color: 'primary.main',
      textDecoration: 'underline',
    },
    '& img': {
      maxWidth: '100%',
      height: 'auto',
      borderRadius: 1,
    },
  };

  return (
    <Box
      sx={{
        width: '100%',
        ...(fullscreen
          ? {
              position: 'fixed',
              inset: 0,
              zIndex: (theme) => theme.zIndex.modal + 10,
              bgcolor: 'background.default',
              p: { xs: 1, sm: 2 },
              display: 'flex',
              flexDirection: 'column',
            }
          : {}),
      }}
    >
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
          ...(fullscreen ? { flexGrow: 1, display: 'flex', flexDirection: 'column' } : {}),
        }}
      >
        {/* TinyMCE-Style Classic MenuBar (File | Edit | Insert | View | Format | Table | Tools) */}
        <Stack
          direction="row"
          spacing={0.5}
          sx={{
            px: 1,
            py: 0.4,
            borderBottom: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.default',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          {[
            { key: 'file', label: mt('rich_editor_menu_file', 'فایل', 'File') },
            { key: 'edit', label: mt('rich_editor_menu_edit', 'ویرایش', 'Edit') },
            { key: 'insert', label: mt('rich_editor_menu_insert', 'درج', 'Insert') },
            { key: 'view', label: mt('rich_editor_menu_view', 'نمایش', 'View') },
            { key: 'format', label: mt('rich_editor_menu_format', 'قالب', 'Format') },
            { key: 'table', label: mt('rich_editor_menu_table', 'جدول', 'Table') },
            { key: 'tools', label: mt('rich_editor_menu_tools', 'ابزارها', 'Tools') },
          ].map((m) => (
            <Button
              key={m.key}
              size="small"
              color="inherit"
              disabled={disabled}
              endIcon={<KeyboardArrowDownRoundedIcon sx={{ fontSize: 14 }} />}
              onMouseDown={saveSelection}
              onClick={(e) => {
                setMenuAnchorEl(e.currentTarget);
                setOpenMenuKey(m.key);
              }}
              sx={{ minWidth: 'auto', px: 1, py: 0.2, fontSize: 12, textTransform: 'none' }}
            >
              {m.label}
            </Button>
          ))}
        </Stack>

        <Menu
          open={Boolean(openMenuKey && menuAnchorEl)}
          anchorEl={menuAnchorEl}
          onClose={() => {
            setOpenMenuKey(null);
            setMenuAnchorEl(null);
          }}
        >
          {openMenuKey === 'file' && [
            <MenuItem
              key="new"
              onClick={() => {
                setOpenMenuKey(null);
                onChange('');
                if (editorRef.current) editorRef.current.innerHTML = '';
              }}
            >
              {mt('rich_editor_menu_new_doc', 'سند جدید (پاک‌کردن محتوا)', 'New Document')}
            </MenuItem>,
            <MenuItem
              key="print"
              onClick={() => {
                setOpenMenuKey(null);
                handlePrintContent();
              }}
            >
              {mt('rich_editor_print', 'چاپ (Print)', 'Print')}
            </MenuItem>,
          ]}
          {openMenuKey === 'edit' && [
            <MenuItem key="undo" onClick={() => { setOpenMenuKey(null); execCommand('undo'); }}>
              {mt('rich_editor_undo', 'بازگشت (Undo)', 'Undo')}
            </MenuItem>,
            <MenuItem key="redo" onClick={() => { setOpenMenuKey(null); execCommand('redo'); }}>
              {mt('rich_editor_redo', 'انجام مجدد (Redo)', 'Redo')}
            </MenuItem>,
            <MenuItem key="selectAll" onClick={() => { setOpenMenuKey(null); execCommand('selectAll'); }}>
              {mt('rich_editor_select_all', 'انتخاب همه', 'Select All')}
            </MenuItem>,
            <MenuItem key="clear" onClick={() => { setOpenMenuKey(null); execCommand('removeFormat'); }}>
              {mt('rich_editor_clear_format', 'پاک‌کردن قالب‌بندی', 'Clear Formatting')}
            </MenuItem>,
          ]}
          {openMenuKey === 'insert' && [
            ...(onUploadImage
              ? [
                  <MenuItem
                    key="upImg"
                    onClick={() => {
                      setOpenMenuKey(null);
                      fileInputRef.current?.click();
                    }}
                  >
                    {mt('rich_editor_upload_image', 'آپلود تصویر', 'Upload Image')}
                  </MenuItem>,
                ]
              : []),
            ...(onFetchMediaLibrary
              ? [
                  <MenuItem
                    key="galImg"
                    onClick={() => {
                      setOpenMenuKey(null);
                      setGalleryPage(0);
                      setGalleryOpen(true);
                    }}
                  >
                    {mt('rich_editor_browse_media', 'انتخاب تصویر از گالری', 'Media Library')}
                  </MenuItem>,
                ]
              : []),
            <MenuItem
              key="urlImg"
              onClick={() => {
                setOpenMenuKey(null);
                saveSelection();
                setImageUrlInput('https://');
                setImageAltInput('');
                setImageWidthInput('320px');
                setImageUrlDialogOpen(true);
              }}
            >
              {mt('rich_editor_image_url', 'درج تصویر با نشانی اینترنتی (URL)', 'Insert Image by URL')}
            </MenuItem>,
            <MenuItem
              key="media"
              onClick={() => {
                setOpenMenuKey(null);
                saveSelection();
                setMediaUrlInput('https://');
                setMediaDialogOpen(true);
              }}
            >
              {mt('rich_editor_insert_media', 'درج ویدئو / صوت (Media)', 'Insert Video / Media')}
            </MenuItem>,
            <MenuItem key="link" onClick={() => { setOpenMenuKey(null); handleOpenLinkDialog(); }}>
              {mt('rich_editor_insert_link', 'افزودن پیوند (Link)', 'Insert Link')}
            </MenuItem>,
            <MenuItem key="hr" onClick={() => { setOpenMenuKey(null); execCommand('insertHorizontalRule'); }}>
              {mt('rich_editor_insert_hr', 'درج خط جداکننده', 'Horizontal Line')}
            </MenuItem>,
          ]}
          {openMenuKey === 'view' && [
            <MenuItem
              key="prev"
              onClick={() => {
                setOpenMenuKey(null);
                setPreviewMode((p) => !p);
                setSourceMode(false);
              }}
            >
              {mt('rich_editor_preview', 'پیش‌نمایش', 'Preview')}
            </MenuItem>,
            <MenuItem
              key="src"
              onClick={() => {
                setOpenMenuKey(null);
                setSourceMode((p) => !p);
                setPreviewMode(false);
              }}
            >
              {mt('rich_editor_html_source', 'نمایش و ویرایش کد HTML', 'Source Code')}
            </MenuItem>,
            <MenuItem
              key="fs"
              onClick={() => {
                setOpenMenuKey(null);
                setFullscreen((p) => !p);
              }}
            >
              {mt('rich_editor_fullscreen', 'تمام‌صفحه', 'Fullscreen')}
            </MenuItem>,
          ]}
          {openMenuKey === 'format' && [
            <MenuItem key="b" onClick={() => { setOpenMenuKey(null); execCommand('bold'); }}>{mt('rich_editor_bold', 'ضخیم (Bold)', 'Bold')}</MenuItem>,
            <MenuItem key="i" onClick={() => { setOpenMenuKey(null); execCommand('italic'); }}>{mt('rich_editor_italic', 'مورب (Italic)', 'Italic')}</MenuItem>,
            <MenuItem key="u" onClick={() => { setOpenMenuKey(null); execCommand('underline'); }}>{mt('rich_editor_underline', 'زیرخط (Underline)', 'Underline')}</MenuItem>,
            <MenuItem key="s" onClick={() => { setOpenMenuKey(null); execCommand('strikeThrough'); }}>{mt('rich_editor_strikethrough', 'خط‌خورده', 'Strikethrough')}</MenuItem>,
            <MenuItem key="rtl" onClick={() => { setOpenMenuKey(null); handleSetDirection('rtl'); }}>{mt('rich_editor_dir_rtl', 'جهت RTL', 'Direction RTL')}</MenuItem>,
            <MenuItem key="ltr" onClick={() => { setOpenMenuKey(null); handleSetDirection('ltr'); }}>{mt('rich_editor_dir_ltr', 'جهت LTR', 'Direction LTR')}</MenuItem>,
          ]}
          {openMenuKey === 'table' && [
            <MenuItem key="insTbl" onClick={() => { setOpenMenuKey(null); handleOpenTableDialog(); }}>
              {mt('rich_editor_insert_table', 'درج جدول جدید', 'Insert Table')}
            </MenuItem>,
          ]}
          {openMenuKey === 'tools' && [
            <MenuItem
              key="srcTool"
              onClick={() => {
                setOpenMenuKey(null);
                setSourceMode((p) => !p);
                setPreviewMode(false);
              }}
            >
              {mt('rich_editor_html_source', 'کد منبع HTML', 'Source Code')}
            </MenuItem>,
            <MenuItem key="clr" onClick={() => { setOpenMenuKey(null); execCommand('removeFormat'); }}>
              {mt('rich_editor_clear_format', 'پاک‌کردن قالب‌بندی', 'Clear Formatting')}
            </MenuItem>,
          ]}
        </Menu>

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
          {/* Undo / Redo */}
          <Tooltip title={mt('rich_editor_undo', 'بازگشت (Undo)', 'Undo')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('undo')}>
                <UndoRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_redo', 'انجام مجدد (Redo)', 'Redo')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('redo')}>
                <RedoRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          {/* Block Format & Font Size */}
          <Select
            size="small"
            value={blockType}
            disabled={!isVisualEditing}
            onMouseDown={saveSelection}
            onChange={(e) => handleBlockChange(String(e.target.value))}
            sx={{ height: 28, fontSize: 12, minWidth: 96 }}
          >
            <MenuItem value="p">{mt('rich_editor_block_p', 'پاراگراف (P)', 'Paragraph')}</MenuItem>
            <MenuItem value="h1">{mt('rich_editor_block_h1', 'تیتر ۱ (H1)', 'Heading 1')}</MenuItem>
            <MenuItem value="h2">{mt('rich_editor_block_h2', 'تیتر ۲ (H2)', 'Heading 2')}</MenuItem>
            <MenuItem value="h3">{mt('rich_editor_block_h3', 'تیتر ۳ (H3)', 'Heading 3')}</MenuItem>
            <MenuItem value="h4">{mt('rich_editor_block_h4', 'تیتر ۴ (H4)', 'Heading 4')}</MenuItem>
            <MenuItem value="blockquote">{mt('rich_editor_blockquote', 'نقل‌قول', 'Blockquote')}</MenuItem>
            <MenuItem value="pre">{mt('rich_editor_block_pre', 'بلوک کد', 'Code Block')}</MenuItem>
          </Select>

          <Select
            size="small"
            value={fontSize}
            disabled={!isVisualEditing}
            onMouseDown={saveSelection}
            onChange={(e) => handleFontSizeChange(String(e.target.value))}
            sx={{ height: 28, fontSize: 12, minWidth: 74 }}
          >
            {FONT_SIZE_OPTIONS.map((sz) => (
              <MenuItem key={sz} value={sz}>
                {sz}
              </MenuItem>
            ))}
          </Select>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          {/* Inline styles */}
          <Tooltip title={mt('rich_editor_bold', 'ضخیم (Bold)', 'Bold')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('bold')}>
                <FormatBoldRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_italic', 'مورب (Italic)', 'Italic')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('italic')}>
                <FormatItalicRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_underline', 'زیرخط (Underline)', 'Underline')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('underline')}>
                <FormatUnderlinedRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_strikethrough', 'خط‌خورده (Strikethrough)', 'Strikethrough')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('strikeThrough')}>
                <StrikethroughSRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_subscript', 'زیرنویس (Subscript)', 'Subscript')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('subscript')}>
                <SubscriptRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_superscript', 'بالانویس (Superscript)', 'Superscript')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('superscript')}>
                <SuperscriptRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_inline_code', 'کد درون‌خطی', 'Inline Code')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={handleInlineCode}>
                <DataObjectRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          {/* Colors */}
          <Tooltip title={mt('rich_editor_text_color', 'رنگ متن', 'Text Color')}>
            <span>
              <IconButton
                size="small"
                disabled={!isVisualEditing}
                onMouseDown={saveSelection}
                onClick={(e) => setTextColorAnchor(e.currentTarget)}
              >
                <FormatColorTextRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_highlight_color', 'رنگ پس‌زمینه متن', 'Highlight Color')}>
            <span>
              <IconButton
                size="small"
                disabled={!isVisualEditing}
                onMouseDown={saveSelection}
                onClick={(e) => setBgColorAnchor(e.currentTarget)}
              >
                <FormatColorFillRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          {/* Lists & Indentation */}
          <Tooltip title={mt('rich_editor_bullet_list', 'فهرست نقطه‌ای', 'Bullet List')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('insertUnorderedList')}>
                <FormatListBulletedRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_numbered_list', 'فهرست شماره‌دار', 'Numbered List')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('insertOrderedList')}>
                <FormatListNumberedRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_indent', 'افزایش تورفتگی', 'Increase Indent')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('indent')}>
                <FormatIndentIncreaseRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_outdent', 'کاهش تورفتگی', 'Decrease Indent')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('outdent')}>
                <FormatIndentDecreaseRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_blockquote', 'نقل‌قول / بیت برجسته', 'Blockquote')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('formatBlock', '<blockquote>')}>
                <FormatQuoteRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          {/* Alignment */}
          <Tooltip title={mt('rich_editor_align_right', 'چینش راست', 'Align Right')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('justifyRight')}>
                <FormatAlignRightRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_align_center', 'چینش وسط', 'Align Center')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('justifyCenter')}>
                <FormatAlignCenterRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_align_left', 'چینش چپ', 'Align Left')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('justifyLeft')}>
                <FormatAlignLeftRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_align_justify', 'تراز دوطرفه (Justify)', 'Justify')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('justifyFull')}>
                <FormatAlignJustifyRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          {/* Direction RTL / LTR */}
          <Tooltip title={mt('rich_editor_dir_rtl', 'جهت راست‌به‌چپ (RTL)', 'Direction RTL')}>
            <span>
              <ToggleButton
                size="small"
                value="rtl"
                selected={activeDir === 'rtl'}
                disabled={disabled || sourceMode}
                onMouseDown={saveSelection}
                onChange={() => handleSetDirection('rtl')}
                sx={{ px: 0.75, py: 0.25, gap: 0.25 }}
              >
                <FormatTextdirectionRToLRoundedIcon fontSize="small" />
                <Typography variant="caption" sx={{ fontWeight: 700, fontSize: 10 }}>
                  RTL
                </Typography>
              </ToggleButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_dir_ltr', 'جهت چپ‌به‌راست (LTR)', 'Direction LTR')}>
            <span>
              <ToggleButton
                size="small"
                value="ltr"
                selected={activeDir === 'ltr'}
                disabled={disabled || sourceMode}
                onMouseDown={saveSelection}
                onChange={() => handleSetDirection('ltr')}
                sx={{ px: 0.75, py: 0.25, gap: 0.25 }}
              >
                <FormatTextdirectionLToRRoundedIcon fontSize="small" />
                <Typography variant="caption" sx={{ fontWeight: 700, fontSize: 10 }}>
                  LTR
                </Typography>
              </ToggleButton>
            </span>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />

          {/* Links, Table, HR, Clear */}
          <Tooltip title={mt('rich_editor_insert_link', 'افزودن پیوند (Link)', 'Insert Link')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={handleOpenLinkDialog}>
                <LinkRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_unlink', 'حذف پیوند (Unlink)', 'Remove Link')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('unlink')}>
                <LinkOffRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_insert_table', 'درج جدول', 'Insert Table')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={handleOpenTableDialog}>
                <TableChartRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_insert_hr', 'درج خط جداکننده', 'Insert Horizontal Line')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('insertHorizontalRule')}>
                <HorizontalRuleRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_clear_format', 'پاک‌کردن قالب‌بندی', 'Clear Formatting')}>
            <span>
              <IconButton size="small" disabled={!isVisualEditing} onClick={() => execCommand('removeFormat')}>
                <FormatClearRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_image_url', 'درج تصویر با نشانی (URL)', 'Insert Image URL')}>
            <span>
              <IconButton
                size="small"
                disabled={!isVisualEditing}
                onMouseDown={saveSelection}
                onClick={() => {
                  saveSelection();
                  setImageUrlInput('https://');
                  setImageAltInput('');
                  setImageWidthInput('320px');
                  setImageUrlDialogOpen(true);
                }}
              >
                <ImageRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_insert_media', 'درج ویدئو / صوت', 'Insert Video / Media')}>
            <span>
              <IconButton
                size="small"
                disabled={!isVisualEditing}
                onMouseDown={saveSelection}
                onClick={() => {
                  saveSelection();
                  setMediaUrlInput('https://');
                  setMediaDialogOpen(true);
                }}
              >
                <VideoLibraryRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_insert_emoji', 'درج ایموجی', 'Insert Emoji')}>
            <span>
              <IconButton
                size="small"
                disabled={!isVisualEditing}
                onMouseDown={saveSelection}
                onClick={(e) => setEmojiAnchor(e.currentTarget)}
              >
                <SentimentSatisfiedAltRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={mt('rich_editor_print', 'چاپ', 'Print')}>
            <span>
              <IconButton size="small" disabled={disabled} onClick={handlePrintContent}>
                <PrintRoundedIcon fontSize="small" />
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
                onClick={() => {
                  saveSelection();
                  fileInputRef.current?.click();
                }}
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
                saveSelection();
                setGalleryPage(0);
                setGalleryOpen(true);
              }}
            >
              {mt('rich_editor_browse_media', 'انتخاب از گالری', 'Media Library')}
            </Button>
          )}

          <Box sx={{ flexGrow: 1 }} />

          <Tooltip title={mt('rich_editor_preview', 'پیش‌نمایش', 'Preview')}>
            <ToggleButton
              size="small"
              value="preview"
              selected={previewMode}
              disabled={disabled}
              onChange={() => {
                setPreviewMode((prev) => {
                  const next = !prev;
                  if (next) setSourceMode(false);
                  return next;
                });
              }}
              sx={{ px: 0.75, py: 0.25 }}
            >
              <VisibilityRoundedIcon fontSize="small" />
            </ToggleButton>
          </Tooltip>

          <Tooltip title={mt('rich_editor_html_source', 'نمایش و ویرایش کد HTML', 'Toggle HTML Source')}>
            <ToggleButton
              size="small"
              value="html"
              selected={sourceMode}
              disabled={disabled}
              onChange={() => {
                setSourceMode((prev) => {
                  const next = !prev;
                  if (next) setPreviewMode(false);
                  return next;
                });
              }}
              sx={{ px: 0.75, py: 0.25 }}
            >
              <CodeRoundedIcon fontSize="small" />
            </ToggleButton>
          </Tooltip>

          <Tooltip
            title={
              fullscreen
                ? mt('rich_editor_exit_fullscreen', 'خروج از تمام‌صفحه', 'Exit Fullscreen')
                : mt('rich_editor_fullscreen', 'حالت تمام‌صفحه', 'Fullscreen')
            }
          >
            <ToggleButton
              size="small"
              value="fullscreen"
              selected={fullscreen}
              onChange={() => setFullscreen((prev) => !prev)}
              sx={{ px: 0.75, py: 0.25 }}
            >
              {fullscreen ? <FullscreenExitRoundedIcon fontSize="small" /> : <FullscreenRoundedIcon fontSize="small" />}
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
            minRows={fullscreen ? 18 : 8}
            disabled={disabled}
            value={value || ''}
            onChange={(e) => {
              const next = e.target.value;
              onChange(maxLength > 0 ? next.slice(0, maxLength) : next);
            }}
            sx={{
              ...(fullscreen ? { flexGrow: 1 } : {}),
              '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
              '& textarea': {
                fontFamily: 'monospace',
                fontSize: 13,
                direction: 'ltr',
                textAlign: 'left',
                resize: fullscreen ? 'none' : 'vertical',
                minHeight: fullscreen ? '100%' : minHeight,
              },
            }}
          />
        ) : previewMode ? (
          <Box
            dir={activeDir}
            dangerouslySetInnerHTML={{ __html: value || '' }}
            sx={{
              minHeight,
              maxHeight: fullscreen ? 'none' : 560,
              flexGrow: fullscreen ? 1 : 0,
              overflowY: 'auto',
              ...richContentSx,
            }}
          />
        ) : (
          <Box ref={bodyWrapperRef} sx={{ position: 'relative', ...(fullscreen ? { flexGrow: 1, display: 'flex', flexDirection: 'column' } : {}) }}>
            <Box
              ref={editorRef}
              contentEditable={!disabled}
              suppressContentEditableWarning
              onInput={() => {
                commitEditorHtml();
                if (selectedImgRef.current) syncSelectedImgOverlay(selectedImgRef.current);
              }}
              onClick={(e) => {
                const target = e.target as HTMLElement | null;
                if (target && target.tagName === 'IMG') {
                  syncSelectedImgOverlay(target as HTMLImageElement);
                } else {
                  syncSelectedImgOverlay(null);
                }
              }}
              onBlur={() => {
                saveSelection();
                commitEditorHtml();
              }}
              onKeyUp={saveSelection}
              onMouseUp={saveSelection}
              data-placeholder={placeholder || ''}
              dir={activeDir}
              sx={{
                minHeight,
                maxHeight: fullscreen ? 'none' : 560,
                flexGrow: fullscreen ? 1 : 0,
                overflowY: 'auto',
                resize: fullscreen ? 'none' : 'vertical',
                ...richContentSx,
                '& img': {
                  maxWidth: '100%',
                  height: 'auto',
                  borderRadius: 1,
                  cursor: 'pointer',
                },
                '&:empty:before': {
                  content: 'attr(data-placeholder)',
                  color: 'text.disabled',
                  pointerEvents: 'none',
                },
              }}
            />

            {/* Interactive Image Resize Overlay & Floating Size/Alignment Bar */}
            {imgOverlayRect && (
              <>
                <Box
                  sx={{
                    position: 'absolute',
                    top: imgOverlayRect.top,
                    left: imgOverlayRect.left,
                    width: imgOverlayRect.width,
                    height: imgOverlayRect.height,
                    border: '2px solid',
                    borderColor: 'primary.main',
                    boxShadow: '0 0 0 2px rgba(99,102,241,0.22)',
                    pointerEvents: 'none',
                    zIndex: 4,
                  }}
                >
                  {/* Dimension badge */}
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 4,
                      left: 4,
                      px: 0.75,
                      py: 0.2,
                      borderRadius: 0.75,
                      bgcolor: 'rgba(15,23,42,0.85)',
                      color: '#fff',
                      fontSize: 10,
                      fontFamily: 'monospace',
                    }}
                  >
                    {imgOverlayRect.width} × {imgOverlayRect.height}
                  </Box>
                  {/* Bottom-right & bottom-left corner drag handles */}
                  <Box
                    onMouseDown={(e) => startCornerResize(e, 1)}
                    title={mt('rich_editor_drag_resize', 'بکشید تا تغییر سایز یابد', 'Drag to resize')}
                    sx={{
                      position: 'absolute',
                      right: -6,
                      bottom: -6,
                      width: 12,
                      height: 12,
                      borderRadius: '2px',
                      bgcolor: 'primary.main',
                      border: '2px solid #fff',
                      cursor: 'nwse-resize',
                      pointerEvents: 'auto',
                    }}
                  />
                  <Box
                    onMouseDown={(e) => startCornerResize(e, -1)}
                    title={mt('rich_editor_drag_resize', 'بکشید تا تغییر سایز یابد', 'Drag to resize')}
                    sx={{
                      position: 'absolute',
                      left: -6,
                      bottom: -6,
                      width: 12,
                      height: 12,
                      borderRadius: '2px',
                      bgcolor: 'primary.main',
                      border: '2px solid #fff',
                      cursor: 'nesw-resize',
                      pointerEvents: 'auto',
                    }}
                  />
                </Box>

                <Paper
                  elevation={6}
                  sx={{
                    position: 'sticky',
                    bottom: 8,
                    mx: 1.5,
                    mb: 1,
                    p: 1,
                    zIndex: 6,
                    border: '1px solid',
                    borderColor: 'primary.main',
                    bgcolor: 'background.paper',
                    borderRadius: 1.5,
                  }}
                >
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
                      <AspectRatioRoundedIcon fontSize="small" color="primary" />
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>
                        {mt('rich_editor_image_resize', 'تغییر اندازه و تراز تصویر', 'Resize & Align Image')}:
                      </Typography>
                      {IMAGE_WIDTH_PRESETS.map((preset) => (
                        <Chip
                          key={preset}
                          size="small"
                          clickable
                          variant="outlined"
                          color="primary"
                          label={preset}
                          onClick={() => applySelectedImgSize(preset, 'auto')}
                        />
                      ))}
                      <Divider orientation="vertical" flexItem />
                      <IconButton
                        size="small"
                        color={imgOverlayRect.align === 'right' ? 'primary' : 'default'}
                        onClick={() => applySelectedImgAlign('right')}
                        title={mt('rich_editor_align_right', 'چینش راست', 'Align Right')}
                      >
                        <FormatAlignRightRoundedIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color={imgOverlayRect.align === 'center' ? 'primary' : 'default'}
                        onClick={() => applySelectedImgAlign('center')}
                        title={mt('rich_editor_align_center', 'چینش وسط', 'Align Center')}
                      >
                        <FormatAlignCenterRoundedIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color={imgOverlayRect.align === 'left' ? 'primary' : 'default'}
                        onClick={() => applySelectedImgAlign('left')}
                        title={mt('rich_editor_align_left', 'چینش چپ', 'Align Left')}
                      >
                        <FormatAlignLeftRoundedIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => applySelectedImgSize('auto', 'auto')}
                        title={mt('rich_editor_reset_size', 'اندازه اصلی', 'Original Size')}
                      >
                        <RestartAltRoundedIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => {
                          if (selectedImgRef.current) {
                            selectedImgRef.current.remove();
                            syncSelectedImgOverlay(null);
                            commitEditorHtml();
                          }
                        }}
                        title={mt('common_delete', 'حذف', 'Delete')}
                      >
                        <DeleteOutlineRoundedIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => syncSelectedImgOverlay(null)} sx={{ ms: 'auto' }}>
                        <CloseRoundedIcon fontSize="small" />
                      </IconButton>
                    </Stack>

                    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <Slider
                        size="small"
                        min={48}
                        max={900}
                        value={Math.min(900, Math.max(48, imgOverlayRect.width))}
                        onChange={(_, val) => {
                          const w = Number(val);
                          const ratio = (imgOverlayRect.naturalHeight || 1) / (imgOverlayRect.naturalWidth || 1);
                          applySelectedImgSize(`${w}px`, keepAspectRatio ? 'auto' : `${Math.round(w * ratio)}px`);
                        }}
                        sx={{ width: 160 }}
                      />
                      <TextField
                        size="small"
                        type="number"
                        label="W (px)"
                        value={customImgW}
                        onChange={(e) => setCustomImgW(e.target.value)}
                        onBlur={() => {
                          const w = Number(customImgW);
                          if (w >= 24) {
                            applySelectedImgSize(`${w}px`, keepAspectRatio ? 'auto' : `${Number(customImgH) || 'auto'}${Number(customImgH) ? 'px' : ''}`);
                          }
                        }}
                        sx={{ width: 92 }}
                      />
                      <IconButton
                        size="small"
                        color={keepAspectRatio ? 'primary' : 'default'}
                        onClick={() => setKeepAspectRatio((p) => !p)}
                        title={mt('rich_editor_aspect_lock', 'حفظ تناسب ابعاد', 'Lock Aspect Ratio')}
                      >
                        {keepAspectRatio ? <LockRoundedIcon fontSize="small" /> : <LockOpenRoundedIcon fontSize="small" />}
                      </IconButton>
                      <TextField
                        size="small"
                        type="number"
                        label="H (px)"
                        disabled={keepAspectRatio}
                        value={customImgH}
                        onChange={(e) => setCustomImgH(e.target.value)}
                        onBlur={() => {
                          if (!keepAspectRatio && Number(customImgH) >= 24 && Number(customImgW) >= 24) {
                            applySelectedImgSize(`${Number(customImgW)}px`, `${Number(customImgH)}px`);
                          }
                        }}
                        sx={{ width: 92 }}
                      />
                      <TextField
                        size="small"
                        label="Alt"
                        value={customImgAlt}
                        onChange={(e) => setCustomImgAlt(e.target.value)}
                        onBlur={() => {
                          if (selectedImgRef.current) {
                            selectedImgRef.current.setAttribute('alt', customImgAlt);
                            commitEditorHtml();
                          }
                        }}
                        sx={{ minWidth: 140, flexGrow: 1 }}
                      />
                    </Stack>
                  </Stack>
                </Paper>
              </>
            )}
          </Box>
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
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Typography variant="caption" color={error ? 'error' : 'text.secondary'}>
            {helperText ||
              mt(
                'rich_editor_hint',
                'پشتیبانی از تگ‌های HTML، تصویر، جدول، تغییر جهت RTL/LTR و تغییر ارتفاع کادر از گوشه پایین',
                'Supports HTML formatting, images, tables, RTL/LTR direction, and vertical resizing'
              )}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Chip
              size="small"
              variant="outlined"
              label={activeDir.toUpperCase()}
              sx={{ height: 18, fontSize: 10, fontWeight: 700 }}
            />
            <Typography variant="caption" color="text.secondary">
              {wordCount} {mt('rich_editor_words', 'کلمه', 'words')}
            </Typography>
            <Typography variant="caption" sx={{ color: charColor, fontWeight: 600 }}>
              {maxLength > 0 ? `${currentLength} / ${maxLength}` : `${currentLength}`}
            </Typography>
          </Stack>
        </Stack>
      </Paper>

      {/* Text Color Popover */}
      <Popover
        open={Boolean(textColorAnchor)}
        anchorEl={textColorAnchor}
        onClose={() => setTextColorAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box sx={{ p: 1.5, maxWidth: 220 }}>
          <Typography variant="caption" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
            {mt('rich_editor_text_color', 'رنگ متن', 'Text Color')}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 0.75, mb: 1 }}>
            {TEXT_COLOR_PALETTE.map((hex) => (
              <Box
                key={hex}
                onClick={() => {
                  execCommand('foreColor', hex);
                  setTextColorAnchor(null);
                }}
                sx={{
                  width: 24,
                  height: 24,
                  borderRadius: 0.75,
                  bgcolor: hex,
                  border: '1px solid',
                  borderColor: 'divider',
                  cursor: 'pointer',
                  '&:hover': { transform: 'scale(1.1)' },
                }}
              />
            ))}
          </Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <input
              type="color"
              aria-label="custom text color"
              onChange={(e) => execCommand('foreColor', e.target.value)}
              style={{ width: 32, height: 24, border: 'none', padding: 0, cursor: 'pointer', background: 'transparent' }}
            />
            <Button
              size="small"
              onClick={() => {
                execCommand('removeFormat');
                setTextColorAnchor(null);
              }}
            >
              {mt('rich_editor_reset_color', 'پیش‌فرض', 'Default')}
            </Button>
          </Stack>
        </Box>
      </Popover>

      {/* Highlight Color Popover */}
      <Popover
        open={Boolean(bgColorAnchor)}
        anchorEl={bgColorAnchor}
        onClose={() => setBgColorAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box sx={{ p: 1.5, maxWidth: 220 }}>
          <Typography variant="caption" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
            {mt('rich_editor_highlight_color', 'رنگ پس‌زمینه متن', 'Highlight Color')}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0.75, mb: 1 }}>
            {HIGHLIGHT_COLOR_PALETTE.map((hex) => (
              <Box
                key={hex}
                onClick={() => {
                  execCommand('hiliteColor', hex);
                  setBgColorAnchor(null);
                }}
                sx={{
                  width: 24,
                  height: 24,
                  borderRadius: 0.75,
                  bgcolor: hex,
                  border: '1px solid',
                  borderColor: 'divider',
                  cursor: 'pointer',
                  '&:hover': { transform: 'scale(1.1)' },
                }}
              />
            ))}
          </Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <input
              type="color"
              aria-label="custom highlight color"
              onChange={(e) => execCommand('hiliteColor', e.target.value)}
              style={{ width: 32, height: 24, border: 'none', padding: 0, cursor: 'pointer', background: 'transparent' }}
            />
            <Button
              size="small"
              onClick={() => {
                execCommand('hiliteColor', 'transparent');
                setBgColorAnchor(null);
              }}
            >
              {mt('rich_editor_reset_color', 'پیش‌فرض', 'Default')}
            </Button>
          </Stack>
        </Box>
      </Popover>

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
            <FormControlLabel
              control={<Checkbox checked={linkNewTab} onChange={(e) => setLinkNewTab(e.target.checked)} size="small" />}
              label={mt('rich_editor_link_new_tab', 'باز شدن در تب جدید', 'Open in new tab')}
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

      {/* Table Modal */}
      <Dialog open={tableDialogOpen} onClose={() => setTableDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{mt('rich_editor_insert_table', 'درج جدول', 'Insert Table')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              fullWidth
              size="small"
              type="number"
              label={mt('rich_editor_table_rows', 'تعداد سطرها', 'Rows')}
              value={tableRows}
              onChange={(e) => setTableRows(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              slotProps={{ htmlInput: { min: 1, max: 20 } }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              label={mt('rich_editor_table_cols', 'تعداد ستون‌ها', 'Columns')}
              value={tableCols}
              onChange={(e) => setTableCols(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
              slotProps={{ htmlInput: { min: 1, max: 12 } }}
            />
            <FormControlLabel
              control={<Checkbox checked={tableHeader} onChange={(e) => setTableHeader(e.target.checked)} size="small" />}
              label={mt('rich_editor_table_header', 'شامل سطر عنوان (Header)', 'Include header row')}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTableDialogOpen(false)}>
            {mt('common_cancel', 'انصراف', 'Cancel')}
          </Button>
          <Button variant="contained" onClick={handleConfirmTable}>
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

      {/* Emoji Picker Popover */}
      <Popover
        open={Boolean(emojiAnchor)}
        anchorEl={emojiAnchor}
        onClose={() => setEmojiAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box sx={{ p: 1.5, maxWidth: 280 }}>
          <Stack spacing={1}>
            {EMOJI_GROUPS.map((grp) => (
              <Box key={grp.labelEn}>
                <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 0.5 }}>
                  {normalizedLang === 'fa' ? grp.labelFa : grp.labelEn}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {grp.items.map((em) => (
                    <IconButton
                      key={em}
                      size="small"
                      onClick={() => {
                        insertHtmlAtCursor(em);
                        setEmojiAnchor(null);
                      }}
                      sx={{ fontSize: 18, p: 0.4 }}
                    >
                      {em}
                    </IconButton>
                  ))}
                </Box>
              </Box>
            ))}
          </Stack>
        </Box>
      </Popover>

      {/* Insert Image by URL Modal */}
      <Dialog open={imageUrlDialogOpen} onClose={() => setImageUrlDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{mt('rich_editor_image_url', 'درج تصویر با نشانی اینترنتی', 'Insert Image by URL')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              fullWidth
              size="small"
              label="URL"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              slotProps={{ htmlInput: { dir: 'ltr' } }}
            />
            <TextField
              fullWidth
              size="small"
              label={mt('rich_editor_image_alt', 'متن جایگزین (Alt)', 'Alt Text')}
              value={imageAltInput}
              onChange={(e) => setImageAltInput(e.target.value)}
            />
            <TextField
              fullWidth
              size="small"
              label={mt('rich_editor_image_width', 'عرض تصویر (مثلاً 320px یا 50%)', 'Width (e.g. 320px or 50%)')}
              value={imageWidthInput}
              onChange={(e) => setImageWidthInput(e.target.value)}
              slotProps={{ htmlInput: { dir: 'ltr' } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setImageUrlDialogOpen(false)}>{mt('common_cancel', 'انصراف', 'Cancel')}</Button>
          <Button
            variant="contained"
            onClick={() => {
              const url = imageUrlInput.trim();
              if (!url) return;
              handleInsertImage(url, imageAltInput.trim(), imageWidthInput.trim());
              setImageUrlDialogOpen(false);
            }}
          >
            {mt('rich_editor_insert', 'درج', 'Insert')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Insert Media / Video Embed Modal */}
      <Dialog open={mediaDialogOpen} onClose={() => setMediaDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{mt('rich_editor_insert_media', 'درج ویدئو / صوت (Media)', 'Insert Video / Media')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              fullWidth
              size="small"
              label="URL (MP4 / Audio / YouTube)"
              value={mediaUrlInput}
              onChange={(e) => setMediaUrlInput(e.target.value)}
              slotProps={{ htmlInput: { dir: 'ltr' } }}
            />
            <Stack direction="row" spacing={1}>
              <TextField
                fullWidth
                size="small"
                label={mt('rich_editor_media_width', 'عرض', 'Width')}
                value={mediaWidthInput}
                onChange={(e) => setMediaWidthInput(e.target.value)}
                slotProps={{ htmlInput: { dir: 'ltr' } }}
              />
              <TextField
                fullWidth
                size="small"
                label={mt('rich_editor_media_height', 'ارتفاع', 'Height')}
                value={mediaHeightInput}
                onChange={(e) => setMediaHeightInput(e.target.value)}
                slotProps={{ htmlInput: { dir: 'ltr' } }}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMediaDialogOpen(false)}>{mt('common_cancel', 'انصراف', 'Cancel')}</Button>
          <Button variant="contained" onClick={handleInsertMediaEmbed}>{mt('rich_editor_insert', 'درج', 'Insert')}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
