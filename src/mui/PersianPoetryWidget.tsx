import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import AutoStoriesRoundedIcon from '@mui/icons-material/AutoStoriesRounded';
import ShuffleRoundedIcon from '@mui/icons-material/ShuffleRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FormatQuoteRoundedIcon from '@mui/icons-material/FormatQuoteRounded';
import TranslateRoundedIcon from '@mui/icons-material/TranslateRounded';
import AutoFixHighRoundedIcon from '@mui/icons-material/AutoFixHighRounded';
import { ensureSayyehBanAnimations } from '../components/animations/styles';
import { getLanguageDirection } from '../languages/supportedLanguages';
import { useMuiTranslator } from './muiI18n';
import {
  fetchPoetProfileById,
  fetchPoetryWorkFullById,
  fetchRandomPersianPoetry,
  resolvePoetImageUrl,
  type PoetProfileSummary,
  type RandomPersianPoetryItem,
} from '../utilities/poetryApi';

export interface RandomPersianPoetryWidgetProps {
  /** آدرس پایه سرویس API_PersianPoetry یا پیشوند آن در APIGateway */
  apiBaseUrl: string;
  /** کد زبان فعال کاربر (99 زبان) */
  languageCode?: string;
  /** کد کشور (اگر IR یا زبان fa باشد فقط پارسی نمایش داده می‌شود) */
  countryCode?: string;
  /** فیلتر اختیاری نوع اثر (1=شعر، 2=سخن بزرگان، 3=نثر) */
  defaultWorkKind?: number | null;
  /** فیلتر اختیاری شاعر خاص */
  poetId?: number | null;
  /** فاصله بروزرسانی خودکار به ثانیه (اختیاری) */
  autoRefreshSeconds?: number;
  /** نمایش فشرده مناسب داشبورد سایر میکروسرویس‌ها */
  compact?: boolean;
  /** رویداد کلیک روی شعر برای ناوبری در اپ میزبان (در صورت نبود، مودال داخلی باز می‌شود) */
  onWorkClick?: (work: RandomPersianPoetryItem) => void;
  /** رویداد کلیک روی نام یا تصویر شاعر (در صورت نبود، مودال پروفایل شاعر باز می‌شود) */
  onPoetClick?: (poetId: number, work: RandomPersianPoetryItem) => void;
}

/**
 * قلم سحرآمیز: متن شعر/سخن را برحسب جهت‌دهی زبان (راست‌به‌چپ برای پارسی/RTL و چپ‌به‌راست برای غیرپارسی/LTR) می‌نویسد
 */
function MagicQuillSvg({ dir }: { dir: 'rtl' | 'ltr' }) {
  return (
    <span
      className="sb-magic-quill"
      aria-hidden="true"
      style={{
        transform: dir === 'rtl' ? 'scaleX(-1)' : 'none',
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <defs>
          <linearGradient id="sbQuillGrad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <path
          d="M20.24 3.76a6.002 6.002 0 0 0-8.49 0L5.1 10.41a2 2 0 0 0-.52.93L3.1 17.6a.75.75 0 0 0 .91.9l6.26-1.48a2 2 0 0 0 .93-.52l6.65-6.65a6.002 6.002 0 0 0 0-8.49l2.39 2.4z"
          fill="url(#sbQuillGrad)"
          stroke="#fef3c7"
          strokeWidth="1.1"
        />
        <path d="M8.5 15.5 17 7" stroke="#fffbeb" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="3.5" cy="19.5" r="1.4" fill="#fbbf24" />
      </svg>
    </span>
  );
}

interface MagicQuillTextProps {
  text: string;
  dir: 'rtl' | 'ltr';
  runId: string | number;
  startDelayMs?: number;
  durationMs?: number;
  variant?: 'body1' | 'body2' | 'h6' | 'subtitle2' | 'caption';
  color?: string;
  sx?: any;
  instant?: boolean;
}

function MagicQuillText({
  text,
  dir,
  runId,
  startDelayMs = 0,
  durationMs = 1100,
  variant = 'body1',
  color,
  sx,
  instant = false,
}: MagicQuillTextProps) {
  const [visibleCount, setVisibleCount] = useState<number>(instant ? text.length : 0);

  useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  useEffect(() => {
    if (instant || !text) {
      setVisibleCount(text.length);
      return undefined;
    }

    setVisibleCount(0);
    let rafId = 0;
    let delayTimer: number | undefined;

    const startAnim = () => {
      const startedAt = performance.now();
      const totalChars = text.length;
      const effectiveDuration = Math.max(420, Math.min(2200, durationMs || totalChars * 28));

      const step = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / effectiveDuration);
        const nextCount = Math.ceil(progress * totalChars);
        setVisibleCount(nextCount);
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };

      rafId = requestAnimationFrame(step);
    };

    if (startDelayMs > 0) {
      delayTimer = window.setTimeout(startAnim, startDelayMs);
    } else {
      startAnim();
    }

    return () => {
      if (delayTimer) window.clearTimeout(delayTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [text, runId, startDelayMs, durationMs, instant]);

  const isWriting = !instant && visibleCount > 0 && visibleCount < text.length;
  const shown = instant ? text : text.slice(0, visibleCount);

  return (
    <Typography
      variant={variant}
      color={color}
      dir={dir}
      style={{
        direction: dir,
        unicodeBidi: 'plaintext',
      }}
      sx={sx}
    >
      <span>{shown}</span>
      {isWriting && <MagicQuillSvg dir={dir} />}
    </Typography>
  );
}

/**
 * ویجت آماده و مشترک نمایش اشعار و سخنان تصادفی بزرگان ایران برای استفاده در تمام فرانت‌اندهای سایه‌بان
 */
export function RandomPersianPoetryWidget({
  apiBaseUrl,
  languageCode,
  countryCode,
  defaultWorkKind = null,
  poetId = null,
  autoRefreshSeconds = 0,
  compact = false,
  onWorkClick,
  onPoetClick,
}: RandomPersianPoetryWidgetProps) {
  const { lang, isRtl, mt } = useMuiTranslator(languageCode, 'rtl');
  const effectiveCountry = countryCode || (lang === 'fa' ? 'IR' : 'US');

  const [workKindFilter, setWorkKindFilter] = useState<number | null>(defaultWorkKind);
  const [item, setItem] = useState<RandomPersianPoetryItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [fullModalWork, setFullModalWork] = useState<RandomPersianPoetryItem | null>(null);
  const [poetModal, setPoetModal] = useState<PoetProfileSummary | null>(null);
  const [writeRunId, setWriteRunId] = useState<number>(0);
  const [skipAnimation, setSkipAnimation] = useState<boolean>(false);
  const loadedRunRef = useRef(0);

  const loadRandom = useCallback(
    async (signal?: AbortSignal) => {
      if (!apiBaseUrl) return;
      setLoading(true);
      setSkipAnimation(false);
      try {
        const res = await fetchRandomPersianPoetry({
          apiBaseUrl,
          languageCode: lang,
          countryCode: effectiveCountry,
          workKind: workKindFilter,
          poetId,
          signal,
        });
        setItem(res);
        loadedRunRef.current += 1;
        setWriteRunId(loadedRunRef.current);
      } catch (err) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setItem(null);
        }
      } finally {
        setLoading(false);
      }
    },
    [apiBaseUrl, lang, effectiveCountry, workKindFilter, poetId]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadRandom(controller.signal);
    return () => controller.abort();
  }, [loadRandom]);

  useEffect(() => {
    if (!autoRefreshSeconds || autoRefreshSeconds < 5) return undefined;
    const id = window.setInterval(() => {
      void loadRandom();
    }, autoRefreshSeconds * 1000);
    return () => window.clearInterval(id);
  }, [autoRefreshSeconds, loadRandom]);

  const featuredVerses = useMemo(() => {
    if (!item?.verses?.length) return [];
    const featured = item.verses.filter((v) => v.isFeatured);
    return (featured.length ? featured : item.verses).slice(0, compact ? 1 : 2);
  }, [item, compact]);

  const poetImgSrc = useMemo(
    () => resolvePoetImageUrl(apiBaseUrl, item?.primaryImageUrl),
    [apiBaseUrl, item?.primaryImageUrl]
  );

  const targetLangDir: 'rtl' | 'ltr' = useMemo(
    () => getLanguageDirection(item?.languageCode || lang),
    [item?.languageCode, lang]
  );

  const handleOpenWork = async () => {
    if (!item) return;
    if (onWorkClick) {
      onWorkClick(item);
      return;
    }
    const full = await fetchPoetryWorkFullById(apiBaseUrl, item.workId, lang, effectiveCountry);
    setFullModalWork(full || item);
  };

  const handleOpenPoet = async () => {
    if (!item) return;
    if (onPoetClick) {
      onPoetClick(item.poetId, item);
      return;
    }
    const profile = await fetchPoetProfileById(apiBaseUrl, item.poetId, lang, effectiveCountry);
    if (profile) setPoetModal(profile);
  };

  return (
    <>
      <Card
        dir={isRtl ? 'rtl' : 'ltr'}
        variant="outlined"
        sx={{
          borderRadius: 3,
          background: (theme) =>
            theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, rgba(25,32,48,0.95) 0%, rgba(16,24,39,0.98) 100%)'
              : 'linear-gradient(135deg, rgba(250,247,240,0.96) 0%, rgba(255,255,255,0.98) 100%)',
          borderColor: 'divider',
          boxShadow: 1,
        }}
      >
        <CardContent sx={{ p: compact ? 2 : 2.75 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.25}
            sx={{
              alignItems: { xs: 'flex-start', sm: 'center' },
              justifyContent: 'space-between',
              mb: 2,
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <AutoStoriesRoundedIcon color="primary" fontSize="small" />
              <Typography variant={compact ? 'subtitle1' : 'h6'} sx={{ fontWeight: 700 }}>
                {mt('poetry_widget_title', 'شعر و سخن تصادفی بزرگان', 'Random Persian Poetry & Wisdom')}
              </Typography>
              {item ? (
                <Chip
                  size="small"
                  color={item.showTranslation ? 'secondary' : 'success'}
                  variant="outlined"
                  icon={<TranslateRoundedIcon fontSize="small" />}
                  label={
                    item.showTranslation
                      ? mt(
                          'poetry_bilingual_rule_badge',
                          `نمایش هم‌زمان پارسی + ترجمه (${(item.languageCode || lang).toUpperCase()})`,
                          `Dual Mode: Persian + ${(item.languageCode || lang).toUpperCase()}`
                        )
                      : mt('poetry_iran_rule_badge', 'حالت نمایش پارسی (ایران)', 'Persian-Only Mode (Iran)')
                  }
                />
              ) : null}
            </Stack>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={workKindFilter ?? 'all'}
                onChange={(_, val) => {
                  if (val !== null) setWorkKindFilter(val === 'all' ? null : Number(val));
                }}
              >
                <ToggleButton value="all">
                  {mt('poetry_kind_all', 'همه آثار و سخن‌ها', 'All')}
                </ToggleButton>
                <ToggleButton value={1}>
                  {mt('poetry_kind_poem', 'اشعار', 'Poems')}
                </ToggleButton>
                <ToggleButton value={2}>
                  {mt('poetry_kind_quote', 'سخن بزرگان', 'Wisdom')}
                </ToggleButton>
              </ToggleButtonGroup>

              <Tooltip title={mt('poetry_magic_pen_replay', 'بازنویسی با قلم سحرآمیز', 'Replay Magic Quill')}>
                <span>
                  <IconButton
                    size="small"
                    color="warning"
                    disabled={loading || !item}
                    onClick={() => {
                      setSkipAnimation(false);
                      loadedRunRef.current += 1;
                      setWriteRunId(loadedRunRef.current);
                    }}
                  >
                    <AutoFixHighRoundedIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>

              <Tooltip title={mt('poetry_widget_next_random', 'تصادفی جدید', 'Next Random')}>
                <span>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={loading ? <CircularProgress size={14} color="inherit" /> : <ShuffleRoundedIcon />}
                    onClick={() => void loadRandom()}
                    disabled={loading}
                  >
                    {mt('poetry_widget_next_random', 'تصادفی جدید', 'Next Random')}
                  </Button>
                </span>
              </Tooltip>
            </Stack>
          </Stack>

          {loading && !item ? (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={22} />
              <Typography variant="body2" color="text.secondary">
                {mt('common_loading', 'در حال بارگذاری...', 'Loading...')}
              </Typography>
            </Stack>
          ) : !item ? (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
              {mt('poetry_widget_empty', 'هنوز شعر یا سخنی برای نمایش تصادفی ثبت نشده است.', 'No approved poems or quotes available yet.')}
            </Typography>
          ) : (
            <Stack spacing={2}>
              {/* اطلاعات شاعر + کلیک برای پروفایل شاعر */}
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
              >
                <Stack
                  direction="row"
                  spacing={1.5}
                  onClick={() => void handleOpenPoet()}
                  sx={{
                    alignItems: 'center',
                    cursor: 'pointer',
                    p: 0.75,
                    borderRadius: 2,
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Avatar
                    src={poetImgSrc || undefined}
                    alt={item.poetNameFa}
                    sx={{ width: compact ? 44 : 54, height: compact ? 44 : 54, bgcolor: 'primary.main' }}
                  >
                    <PersonRoundedIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      {item.poetNameFa}
                      {item.poetPenNameFa ? ` (${item.poetPenNameFa})` : ''}
                    </Typography>
                    {item.showTranslation && item.poetNameLocalized ? (
                      <Typography variant="caption" color="secondary.main" sx={{ display: 'block' }}>
                        {item.poetNameLocalized}
                        {item.poetEraLocalized ? ` · ${item.poetEraLocalized}` : ''}
                      </Typography>
                    ) : item.poetEraFa ? (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {item.poetEraFa}
                      </Typography>
                    ) : null}
                  </Box>
                </Stack>

                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                  <Chip
                    size="small"
                    variant="outlined"
                    label={
                      item.showTranslation && item.formNameLocalized
                        ? `${item.formNameFa} / ${item.formNameLocalized}`
                        : item.formNameFa
                    }
                  />
                  {item.randomIdSource || item.dataSource ? (
                    <Chip
                      size="small"
                      variant="outlined"
                      color="info"
                      label={`${mt('poetry_widget_cache_source', 'منبع واکشی', 'Fetch Source')}: ${item.randomIdSource || item.dataSource}`}
                    />
                  ) : null}
                </Stack>
              </Stack>

              <Divider />

              {/* متن اصیل پارسی با قلم سحرآمیز (راست به چپ) */}
              <Box
                dir="rtl"
                onClick={() => {
                  if (!skipAnimation) {
                    setSkipAnimation(true);
                  } else {
                    void handleOpenWork();
                  }
                }}
                sx={{
                  cursor: 'pointer',
                  p: compact ? 1.5 : 2,
                  borderRadius: 2,
                  bgcolor: (theme) =>
                    theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(139,92,246,0.04)',
                  border: '1px dashed',
                  borderColor: 'divider',
                  '&:hover': { borderColor: 'primary.main' },
                }}
              >
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700 }}>
                    <FormatQuoteRoundedIcon fontSize="inherit" sx={{ verticalAlign: 'middle', ml: 0.5 }} />
                    {item.titleFa}
                  </Typography>
                  {item.sourceReferenceFa ? (
                    <Typography variant="caption" color="text.secondary">
                      {item.sourceReferenceFa}
                    </Typography>
                  ) : null}
                </Stack>

                {featuredVerses.length > 0 ? (
                  <Stack spacing={1.25}>
                    {featuredVerses.map((v, vIdx) => (
                      <Box
                        key={v.verseId}
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: v.hemistich2Fa ? { xs: '1fr', md: '1fr 1fr' } : '1fr',
                          gap: 1.5,
                          textAlign: 'center',
                        }}
                      >
                        <MagicQuillText
                          text={v.hemistich1Fa || ''}
                          dir="rtl"
                          runId={`${writeRunId}-h1-${v.verseId}`}
                          startDelayMs={vIdx * 950}
                          durationMs={900}
                          instant={skipAnimation}
                          variant={compact ? 'body1' : 'h6'}
                          sx={{ fontWeight: 500, lineHeight: 1.9 }}
                        />
                        {v.hemistich2Fa ? (
                          <MagicQuillText
                            text={v.hemistich2Fa}
                            dir="rtl"
                            runId={`${writeRunId}-h2-${v.verseId}`}
                            startDelayMs={vIdx * 950 + 520}
                            durationMs={900}
                            instant={skipAnimation}
                            variant={compact ? 'body1' : 'h6'}
                            sx={{ fontWeight: 500, lineHeight: 1.9 }}
                          />
                        ) : null}
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <MagicQuillText
                    text={item.previewFa || ''}
                    dir="rtl"
                    runId={`${writeRunId}-prev`}
                    durationMs={1200}
                    instant={skipAnimation}
                    variant="body1"
                    sx={{ textAlign: 'center', lineHeight: 1.9 }}
                  />
                )}

                {/* نمایش همزمان ترجمه با قلم سحرآمیز برحسب جهت‌دهی زبان انتخابی (چپ‌به‌راست یا راست‌به‌چپ) */}
                {item.showTranslation ? (
                  <Box
                    dir={targetLangDir}
                    style={{
                      direction: targetLangDir,
                      textAlign: targetLangDir === 'rtl' ? 'right' : 'left',
                    }}
                    sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}
                  >
                    <Typography
                      variant="caption"
                      color="secondary.main"
                      sx={{ fontWeight: 700, display: 'block', mb: 0.5 }}
                    >
                      {mt('poetry_widget_translation', 'ترجمه به زبان انتخابی', 'Translation in Your Language')} ({item.languageCode.toUpperCase()})
                    </Typography>
                    {item.titleLocalized ? (
                      <MagicQuillText
                        text={item.titleLocalized}
                        dir={targetLangDir}
                        runId={`${writeRunId}-tr-title`}
                        startDelayMs={featuredVerses.length * 700}
                        durationMs={750}
                        instant={skipAnimation}
                        variant="subtitle2"
                        sx={{ fontWeight: 600, mb: 0.5 }}
                      />
                    ) : null}
                    {featuredVerses.some((v) => v.hemistich1Localized) ? (
                      featuredVerses.map((v, vIdx) => (
                        <MagicQuillText
                          key={`tr-${v.verseId}`}
                          text={[v.hemistich1Localized, v.hemistich2Localized].filter(Boolean).join(' / ')}
                          dir={targetLangDir}
                          runId={`${writeRunId}-tr-v-${v.verseId}`}
                          startDelayMs={featuredVerses.length * 750 + 350 + vIdx * 650}
                          durationMs={950}
                          instant={skipAnimation}
                          variant="body2"
                          color="text.secondary"
                          sx={{ lineHeight: 1.7 }}
                        />
                      ))
                    ) : item.previewLocalized ? (
                      <MagicQuillText
                        text={item.previewLocalized}
                        dir={targetLangDir}
                        runId={`${writeRunId}-tr-prev`}
                        startDelayMs={featuredVerses.length * 750 + 350}
                        durationMs={950}
                        instant={skipAnimation}
                        variant="body2"
                        color="text.secondary"
                      />
                    ) : null}
                  </Box>
                ) : null}
              </Box>

              {/* دکمه‌های تعامل */}
              <Stack
                direction="row"
                sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
              >
                <Button size="small" variant="text" startIcon={<PersonRoundedIcon />} onClick={() => void handleOpenPoet()}>
                  {mt('poetry_widget_view_poet', 'مشاهده اطلاعات شاعر', 'View Poet Profile')}
                </Button>
                <Button size="small" variant="outlined" endIcon={<OpenInNewRoundedIcon />} onClick={() => void handleOpenWork()}>
                  {mt('poetry_widget_read_full', 'مشاهده کل شعر / باقی ابیات', 'Read Full Poem / All Verses')}
                </Button>
              </Stack>
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* مودال داخلی مشاهده کل ابیات شعر هنگام استفاده در سایر فرانت‌اندها */}
      <Dialog open={Boolean(fullModalWork)} onClose={() => setFullModalWork(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{fullModalWork?.titleFa}</span>
          <IconButton onClick={() => setFullModalWork(null)} size="small">
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {fullModalWork ? (
            <Stack spacing={1.5} dir="rtl">
              <Typography variant="subtitle2" color="primary">
                {fullModalWork.poetNameFa} · {fullModalWork.formNameFa}
                {fullModalWork.sourceReferenceFa ? ` · ${fullModalWork.sourceReferenceFa}` : ''}
              </Typography>
              <Divider />
              {fullModalWork.verses.map((v, idx) => (
                <Box
                  key={v.verseId || idx}
                  sx={{ py: 0.75, borderBottom: '1px dashed', borderColor: 'divider' }}
                >
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: v.hemistich2Fa ? { xs: '1fr', md: '1fr 1fr' } : '1fr',
                      gap: 1.5,
                      textAlign: 'center',
                    }}
                  >
                    <Typography variant="body1">{v.hemistich1Fa}</Typography>
                    {v.hemistich2Fa ? <Typography variant="body1">{v.hemistich2Fa}</Typography> : null}
                  </Box>
                  {fullModalWork.showTranslation && (v.hemistich1Localized || v.hemistich2Localized) ? (
                    <Typography
                      variant="caption"
                      color="secondary.main"
                      dir={isRtl ? 'rtl' : 'ltr'}
                      sx={{ display: 'block', textAlign: 'center', mt: 0.5 }}
                    >
                      {[v.hemistich1Localized, v.hemistich2Localized].filter(Boolean).join(' / ')}
                    </Typography>
                  ) : null}
                </Box>
              ))}
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFullModalWork(null)}>
            {mt('common_close', 'بستن', 'Close')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* مودال داخلی پروفایل شاعر هنگام کلیک روی عکس یا نام شاعر */}
      <Dialog open={Boolean(poetModal)} onClose={() => setPoetModal(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{poetModal?.fullNameFa}</span>
          <IconButton onClick={() => setPoetModal(null)} size="small">
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {poetModal ? (
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Avatar
                  src={resolvePoetImageUrl(apiBaseUrl, poetModal.images?.[0]?.imageUrl) || undefined}
                  sx={{ width: 72, height: 72 }}
                >
                  <PersonRoundedIcon fontSize="large" />
                </Avatar>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {poetModal.fullNameFa}
                  </Typography>
                  {poetModal.showTranslation && poetModal.fullNameLocalized ? (
                    <Typography variant="body2" color="secondary.main">
                      {poetModal.fullNameLocalized}
                    </Typography>
                  ) : null}
                  <Typography variant="caption" color="text.secondary">
                    {[poetModal.eraFa, poetModal.birthPlaceFa, poetModal.tombPlaceFa].filter(Boolean).join(' · ')}
                  </Typography>
                </Box>
              </Stack>
              {poetModal.biographyFa ? (
                <Typography variant="body2" dir="rtl" sx={{ lineHeight: 1.8 }}>
                  {poetModal.biographyFa}
                </Typography>
              ) : null}
              {poetModal.showTranslation && poetModal.biographyLocalized ? (
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                  {poetModal.biographyLocalized}
                </Typography>
              ) : null}
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPoetModal(null)}>
            {mt('common_close', 'بستن', 'Close')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
