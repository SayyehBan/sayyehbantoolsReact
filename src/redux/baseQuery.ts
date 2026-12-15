import { fetchBaseQuery, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { getSayehBanDiagnostics } from '../diagnostics/diagnosticsClient';
import { detectActiveUiLanguage } from '../i18n/backendMessageLocalizer';
import { extractApiErrorMessage } from '../utilities/apiErrors';

export interface DynamicBaseQueryConfig {
  getBaseUrl: () => string;
  tokenStorageKey: string;
  transformUrl?: (url: string) => string;
  reportDiagnostics?: boolean;
  getFallbackBaseUrls?: () => string[];
  onBaseUrlResolved?: (resolvedUrl: string) => void;
  healthProbePath?: string;
}

function buildDefaultFallbackUrls(currentBase: string): string[] {
  if (typeof window === 'undefined' || !window.location?.hostname) return [];
  const host = window.location.hostname;
  const candidates: string[] = [];
  try {
    const parsed = new URL(currentBase);
    const port = parsed.port ? `:${parsed.port}` : '';
    if (parsed.hostname !== host) {
      candidates.push(`${parsed.protocol}//${host}${port}`);
    }
    if (parsed.hostname !== 'localhost') {
      candidates.push(`${parsed.protocol}//localhost${port}`);
    }
  } catch {
    // ignore invalid URL
  }
  return candidates;
}

export function createDynamicBaseQuery(
  config: DynamicBaseQueryConfig
): BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> {
  const {
    getBaseUrl,
    tokenStorageKey,
    transformUrl,
    reportDiagnostics = true,
    getFallbackBaseUrls,
    onBaseUrlResolved,
    healthProbePath = 'api/System/Health',
  } = config;

  const makeRawQuery = (baseUrl: string) =>
    fetchBaseQuery({
      baseUrl: `${baseUrl.replace(/\/+$/, '')}/`,
      prepareHeaders: (headers, { getState }) => {
        const stateToken = (getState() as any)?.auth?.token;
        const storageToken =
          typeof window !== 'undefined' ? window.localStorage.getItem(tokenStorageKey) : null;
        const token = stateToken || storageToken;
        if (token) {
          headers.set('Authorization', `Bearer ${token}`);
        }
        const activeLang = detectActiveUiLanguage();
        if (activeLang) {
          headers.set('X-Client-Language', activeLang);
        }
        return headers;
      },
    });

  return async (args, api, extraOptions) => {
    const currentBase = getBaseUrl().replace(/\/+$/, '');
    const normalizedArgs = transformUrl
      ? typeof args === 'string'
        ? transformUrl(args)
        : { ...args, url: transformUrl(args.url) }
      : args;

    const reqUrl =
      typeof normalizedArgs === 'string' ? normalizedArgs : normalizedArgs.url;
    const reqMethod =
      typeof normalizedArgs === 'string' ? 'GET' : normalizedArgs.method || 'GET';
    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

    let result = await makeRawQuery(currentBase)(normalizedArgs, api, extraOptions);

    if (
      result.error &&
      (result.error.status === 'FETCH_ERROR' || result.error.status === 'TIMEOUT_ERROR')
    ) {
      const customFallbacks = getFallbackBaseUrls ? getFallbackBaseUrls() : [];
      const candidates = Array.from(
        new Set([...customFallbacks, ...buildDefaultFallbackUrls(currentBase)].map((u) => u.replace(/\/+$/, '')))
      ).filter((u) => u && u !== currentBase);

      for (const candidate of candidates) {
        try {
          const probe = await fetch(`${candidate}/${healthProbePath.replace(/^\/+/, '')}`, {
            method: 'GET',
            cache: 'no-store',
          });
          if (probe.ok) {
            onBaseUrlResolved?.(candidate);
            result = await makeRawQuery(candidate)(normalizedArgs, api, extraOptions);
            break;
          }
        } catch {
          // try next candidate
        }
      }
    }

    if (reportDiagnostics) {
      const client = getSayehBanDiagnostics();
      if (client) {
        const elapsedMs =
          (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;
        const err = result.error as FetchBaseQueryError | undefined;
        const statusCode =
          err && typeof err.status === 'number'
            ? err.status
            : result.meta?.response?.status ?? 200;
        const isNetworkError =
          err?.status === 'FETCH_ERROR' ||
          err?.status === 'TIMEOUT_ERROR' ||
          err?.status === 'PARSING_ERROR';

        if (err || elapsedMs >= 1500) {
          client.captureHttpSignal({
            url: reqUrl,
            method: reqMethod,
            statusCode: typeof statusCode === 'number' ? statusCode : null,
            elapsedMs,
            correlationId: result.meta?.response?.headers?.get('x-correlation-id'),
            errorMessage: err ? extractApiErrorMessage(err) : null,
            isNetworkError,
          });
        }
      }
    }

    return result;
  };
}
