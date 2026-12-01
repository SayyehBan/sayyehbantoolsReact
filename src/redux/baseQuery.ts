import { fetchBaseQuery, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { getSayehBanDiagnostics } from '../diagnostics/diagnosticsClient';
import { extractApiErrorMessage } from '../utilities/apiErrors';

export interface DynamicBaseQueryConfig {
  getBaseUrl: () => string;
  tokenStorageKey: string;
  transformUrl?: (url: string) => string;
  reportDiagnostics?: boolean;
}

export function createDynamicBaseQuery(
  config: DynamicBaseQueryConfig
): BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> {
  const { getBaseUrl, tokenStorageKey, transformUrl, reportDiagnostics = true } = config;

  return async (args, api, extraOptions) => {
    const baseUrl = `${getBaseUrl().replace(/\/+$/, '')}/`;
    const rawBaseQuery = fetchBaseQuery({
      baseUrl,
      prepareHeaders: (headers, { getState }) => {
        const stateToken = (getState() as any)?.auth?.token;
        const storageToken =
          typeof window !== 'undefined' ? window.localStorage.getItem(tokenStorageKey) : null;
        const token = stateToken || storageToken;
        if (token) {
          headers.set('Authorization', `Bearer ${token}`);
        }
        return headers;
      },
    });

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

    const result = await rawBaseQuery(normalizedArgs, api, extraOptions);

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
