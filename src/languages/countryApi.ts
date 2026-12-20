export interface CountrySpokenLanguageItem {
  languageID?: number | null;
  languageCode: string;
  languageCodeRegion?: string | null;
  languageName?: string | null;
  localizedLanguageNames?: string | null;
  textDirection?: 'rtl' | 'ltr' | string;
  isOfficial?: boolean;
  isPrimary?: boolean;
}

export interface CountryInfoItem {
  countryNameId: number;
  countryCode: string;
  isoAlpha3?: string | null;
  countryName: string;
  nativeName?: string | null;
  nationalityName?: string | null;
  phoneCode?: string | null;
  currencyCode?: string | null;
  currencySymbol?: string | null;
  currencyName?: string | null;
  defaultTimeZoneId?: string | null;
  timeZonesJson?: string | null;
  timeZones?: string[];
  defaultCalendarType?: string;
  calendarTypesJson?: string | null;
  calendarTypes?: string[];
  yearOffset?: number;
  defaultLanguageCode?: string;
  defaultLanguageID?: number | null;
  defaultLanguageName?: string | null;
  defaultLanguageNativeName?: string | null;
  textDirection?: 'rtl' | 'ltr' | string;
  primaryDayOffWeekRow?: number;
  weekendWeekRows?: string | null;
  useNativeDigits?: boolean;
  excludeArabicOccasions?: boolean;
  spokenLanguagesJson?: string | null;
  spokenLanguages?: CountrySpokenLanguageItem[];
  isApproved?: boolean;
  isVisible?: boolean;
}

export interface CountryTimeZoneItem {
  countryNameId: number;
  countryCode: string;
  countryName: string;
  nativeName?: string | null;
  timeZoneId: string;
  isDefault?: boolean;
  defaultCalendarType?: string;
  defaultLanguageCode?: string;
  textDirection?: 'rtl' | 'ltr' | string;
}

export interface CountryPhoneCodeItem {
  countryNameId: number;
  countryCode: string;
  countryName: string;
  nativeName?: string | null;
  phoneCode: string;
  defaultLanguageCode?: string;
  textDirection?: 'rtl' | 'ltr' | string;
}

export interface LanguageWithCountryItem {
  languageID: number;
  languageCode: string;
  languageCodeRegion?: string | null;
  localizedLanguageNames: string;
  languageName?: string | null;
  textDirection: 'rtl' | 'ltr' | string;
  countryNameId?: number | null;
  countryCode?: string | null;
  countryName?: string | null;
  phoneCode?: string | null;
  defaultTimeZoneId?: string | null;
  defaultCalendarType?: string | null;
  yearOffset?: number | null;
  analyzerName?: string | null;
  tokenizer?: string | null;
  filters?: string | null;
}

function buildUrl(
  baseUrl: string,
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  const cleanBase = String(baseUrl || '').replace(/\/+$/, '');
  const cleanPath = path.replace(/^\/+/, '');
  const url = cleanBase ? `${cleanBase}/${cleanPath}` : `/${cleanPath}`;
  if (!params) return url;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v) !== '') {
      qs.set(k, String(v));
    }
  }
  const qStr = qs.toString();
  return qStr ? `${url}?${qStr}` : url;
}

async function fetchJsonArray<T>(
  url: string,
  fetcher: typeof fetch = fetch,
  headers?: Record<string, string>
): Promise<T[]> {
  const res = await fetcher(url, {
    method: 'GET',
    headers: { Accept: 'application/json', ...(headers || {}) },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export function resolveLanguageApiBaseUrl(
  apiBaseUrl?: string,
  gatewayUrl?: string,
  languagePrefix = 'language'
): string {
  if (apiBaseUrl && apiBaseUrl.trim()) return apiBaseUrl.trim().replace(/\/+$/, '');
  if (gatewayUrl && gatewayUrl.trim()) {
    const gw = gatewayUrl.trim().replace(/\/+$/, '');
    const pref = languagePrefix.replace(/^\/+|\/+$/g, '');
    return pref ? `${gw}/${pref}` : gw;
  }
  return '';
}

export async function fetchCountries(
  apiBaseUrl: string,
  opts: { languageCode?: string; onlyActive?: boolean; search?: string; fetcher?: typeof fetch; headers?: Record<string, string> } = {}
): Promise<CountryInfoItem[]> {
  const url = buildUrl(apiBaseUrl, 'api/Countries/GetAll', {
    languageCode: opts.languageCode || 'fa',
    onlyActive: opts.onlyActive ?? true,
    search: opts.search,
  });
  return fetchJsonArray<CountryInfoItem>(url, opts.fetcher, opts.headers);
}

export async function searchCountriesRemote(
  apiBaseUrl: string,
  opts: { languageCode?: string; search?: string; maxResults?: number; fetcher?: typeof fetch; headers?: Record<string, string> } = {}
): Promise<CountryInfoItem[]> {
  const url = buildUrl(apiBaseUrl, 'api/Countries/Search', {
    languageCode: opts.languageCode || 'fa',
    search: opts.search,
    maxResults: opts.maxResults ?? 50,
  });
  return fetchJsonArray<CountryInfoItem>(url, opts.fetcher, opts.headers);
}

export async function fetchCountryLanguages(
  apiBaseUrl: string,
  opts: { countryNameId?: number; countryCode?: string; uiLanguageCode?: string; fetcher?: typeof fetch; headers?: Record<string, string> } = {}
): Promise<any[]> {
  const url = buildUrl(apiBaseUrl, 'api/Countries/GetLanguages', {
    countryNameId: opts.countryNameId,
    countryCode: opts.countryCode,
    uiLanguageCode: opts.uiLanguageCode || 'fa',
  });
  return fetchJsonArray<any>(url, opts.fetcher, opts.headers);
}

export async function fetchCountryTimeZones(
  apiBaseUrl: string,
  opts: { languageCode?: string; search?: string; countryCode?: string; fetcher?: typeof fetch; headers?: Record<string, string> } = {}
): Promise<CountryTimeZoneItem[]> {
  const url = buildUrl(apiBaseUrl, 'api/Countries/GetTimeZones', {
    languageCode: opts.languageCode || 'fa',
    search: opts.search,
    countryCode: opts.countryCode,
  });
  return fetchJsonArray<CountryTimeZoneItem>(url, opts.fetcher, opts.headers);
}

export async function fetchCountryPhoneCodes(
  apiBaseUrl: string,
  opts: { languageCode?: string; search?: string; fetcher?: typeof fetch; headers?: Record<string, string> } = {}
): Promise<CountryPhoneCodeItem[]> {
  const url = buildUrl(apiBaseUrl, 'api/Countries/GetPhoneCodes', {
    languageCode: opts.languageCode || 'fa',
    search: opts.search,
  });
  return fetchJsonArray<CountryPhoneCodeItem>(url, opts.fetcher, opts.headers);
}

export async function fetchCountriesByIds(
  apiBaseUrl: string,
  opts: {
    ids: number[];
    languageCode?: string;
    fetcher?: typeof fetch;
    headers?: Record<string, string>;
  }
): Promise<CountryInfoItem[]> {
  const uniqueIds = Array.from(
    new Set(
      (opts.ids || [])
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0)
    )
  );
  if (uniqueIds.length === 0) return [];
  const fetchFn = opts.fetcher ?? fetch;
  const base = (apiBaseUrl || '').trim().replace(/\/+$/, '');
  const url = `${base}/api/Countries/GetByIds`;
  const res = await fetchFn(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json; charset=utf-8',
      ...(opts.headers || {}),
    },
    body: JSON.stringify({
      ids: uniqueIds,
      languageCode: opts.languageCode || 'fa',
    }),
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => []);
  return Array.isArray(data) ? data : [];
}

export async function fetchLanguagesWithCountries(
  apiBaseUrl: string,
  opts: { languageCode?: string; search?: string; fetcher?: typeof fetch; headers?: Record<string, string> } = {}
): Promise<LanguageWithCountryItem[]> {
  const url = buildUrl(apiBaseUrl, 'api/LanguagesCode/GetWithCountries', {
    languageCode: opts.languageCode || 'fa',
    search: opts.search,
  });
  return fetchJsonArray<LanguageWithCountryItem>(url, opts.fetcher, opts.headers);
}

/**
 * Compute current UTC offset string (e.g. "UTC+03:30") for an IANA timezone using standard Intl.
 */
export function getTimeZoneUtcOffsetLabel(timeZoneId: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZoneId,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date());
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value || '';
    return tzPart.replace('GMT', 'UTC') || 'UTC';
  } catch {
    return 'UTC';
  }
}
