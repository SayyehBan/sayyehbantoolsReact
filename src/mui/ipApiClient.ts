import React from 'react';
import ReactCountryFlag from 'react-country-flag';
import FlagIranSvg from '../assets/Flag_Iran.svg';

export interface IpServiceApiConfig {
  /** Base URL for API_IP_Addresses (e.g. "http://localhost:8095/ip/api/v1" or "http://localhost:93/api/v1"). */
  apiBaseUrl?: string;
  /** Optional Bearer JWT token. */
  token?: string;
  /** Optional extra HTTP headers. */
  headers?: Record<string, string>;
  /** Custom fetch implementation (defaults to global fetch). */
  fetcher?: typeof fetch;
}

export function buildIpApiUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, string | number | boolean | null | undefined>
): string {
  const cleanBase = (baseUrl || '/ip/api/v1').replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${cleanBase}${cleanPath}`;
  if (!query) return url;

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

export async function requestIpApi<T>(
  config: IpServiceApiConfig,
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    query?: Record<string, string | number | boolean | null | undefined>;
    body?: unknown;
  }
): Promise<T> {
  const fetchFn = config.fetcher || fetch;
  const url = buildIpApiUrl(config.apiBaseUrl || '/ip/api/v1', path, options?.query);
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(config.headers || {}),
  };
  if (config.token) {
    headers.Authorization = config.token.startsWith('Bearer ')
      ? config.token
      : `Bearer ${config.token}`;
  }
  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetchFn(url, {
    method: options?.method || 'GET',
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let parsed: any = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }

  if (!res.ok) {
    const errMsg =
      (parsed && (parsed.message || parsed.Message || parsed.Reason || parsed.reason)) ||
      (typeof parsed === 'string' && parsed) ||
      `HTTP ${res.status}`;
    const err = new Error(errMsg) as Error & { status?: number; data?: unknown };
    err.status = res.status;
    err.data = parsed;
    throw err;
  }

  return parsed as T;
}

export const renderCountryFlagBadge = (
  countryCode?: string | null,
  label?: string | null,
  size: 'sm' | 'md' = 'sm'
) => {
  const code = (countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  const flagStyle: React.CSSProperties = {
    width: size === 'sm' ? 20 : 26,
    height: size === 'sm' ? 15 : 19,
    borderRadius: 3,
    objectFit: 'cover',
    flexShrink: 0,
    display: 'inline-block',
    boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
  };
  if (code === 'IR') {
    return React.createElement('img', {
      src: FlagIranSvg,
      alt: label || 'Iran',
      title: label || 'Iran',
      style: flagStyle,
    });
  }
  return React.createElement(ReactCountryFlag, {
    countryCode: code,
    svg: true,
    title: label || code,
    style: flagStyle,
  });
};
