import { fetchBaseQuery, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';

export interface DynamicBaseQueryConfig {
  getBaseUrl: () => string;
  tokenStorageKey: string;
  transformUrl?: (url: string) => string;
}

export function createDynamicBaseQuery(
  config: DynamicBaseQueryConfig
): BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> {
  const { getBaseUrl, tokenStorageKey, transformUrl } = config;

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

    return rawBaseQuery(normalizedArgs, api, extraOptions);
  };
}
