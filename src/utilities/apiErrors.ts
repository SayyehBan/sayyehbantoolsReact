export type MuiChipColor = 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';

export function getHttpStatusColor(code: number | string | null | undefined): MuiChipColor {
  const n = Number(code);
  if (!n) return 'default';
  if (n >= 500) return 'error';
  if (n >= 400) return 'warning';
  if (n >= 300) return 'info';
  return 'success';
}

export function getSerilogLevelColor(level: string | null | undefined): MuiChipColor {
  const l = String(level || '').toLowerCase();
  if (l === 'fatal' || l === 'error') return 'error';
  if (l === 'warning') return 'warning';
  if (l === 'information') return 'info';
  return 'default';
}

import { resolveBackendMessage } from '../i18n/backendMessageLocalizer';

export function extractApiErrorMessage(
  err: any,
  networkFallback = 'Network error',
  t?: (key: string, vars?: Record<string, string | number>) => string,
  languageCode?: string
): string {
  const data = err?.data;
  if (Array.isArray(data) && data.length > 0) {
    const msgs = data
      .map((item) => item?.message || item?.Message)
      .filter(Boolean)
      .map((m) => resolveBackendMessage(m, { t, languageCode, fallback: networkFallback }));
    if (msgs.length > 0) return msgs.join(' | ');
  }
  if (typeof data === 'string' && data.trim()) {
    return resolveBackendMessage(data.trim(), { t, languageCode, fallback: networkFallback });
  }
  if (data && typeof data === 'object') {
    if (data.message || data.Message) {
      return resolveBackendMessage(data.message || data.Message, {
        t,
        languageCode,
        fallback: networkFallback,
      });
    }
    if (data.title) {
      return resolveBackendMessage(data.title, { t, languageCode, fallback: networkFallback });
    }
  }
  if (err?.status === 'FETCH_ERROR' || err?.status === 'TIMEOUT_ERROR') {
    return networkFallback;
  }
  return resolveBackendMessage(err?.message || err?.error || networkFallback, {
    t,
    languageCode,
    fallback: networkFallback,
  });
}
