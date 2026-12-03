export interface SqlI18nextBackendOptions {
  /** Base Gateway URL or function returning current Gateway URL (default: http://localhost:8095) */
  getGatewayUrl: () => string;
  /** Registered Service Tag in LanguageDB (e.g., react-api-gateway, react-ip-addresses) */
  serviceCode: string;
  /** App version passed as cache buster query param */
  appVersion?: string;
  /** Optional prefix path before /api/I18nTranslations (empty when Gateway has direct route) */
  languagePrefix?: string;
  /** Embedded Persian fallback dictionary (only fa & en live locally) */
  fallbackFa?: Record<string, string>;
  /** Embedded English fallback dictionary (only fa & en live locally) */
  fallbackEn?: Record<string, string>;
  /** Optional localStorage flag to enable strict visible missing error markers */
  strictStorageKey?: string;
}

const REPORTED_MISSING_KEYS = new Set<string>();
const IGNORED_OPTION_KEYS = new Set([
  'defaultValue',
  'ns',
  'lng',
  'lngs',
  'fallbackLng',
  'fallbackNS',
  'count',
  'context',
  'returnObjects',
  'joinArrays',
  'postProcess',
  'interpolation',
  'skipInterpolation',
]);

function normalizeGateway(url: string): string {
  return (url || 'http://localhost:8095').trim().replace(/\/+$/, '');
}

export function isStrictMissingI18nMode(storageKey = 'sb_i18n_strict_missing'): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

export function extractMissingParamNames(options?: Record<string, unknown>): string[] {
  if (!options || typeof options !== 'object') return [];
  return Object.keys(options).filter((k) => !IGNORED_OPTION_KEYS.has(k) && options[k] !== undefined);
}

/**
 * Reports a missing plain or parameterized translation key to API_Language / LanguageDB
 * once per browser session per (serviceCode, languageCode, key).
 */
export function reportMissingI18nKey(
  gatewayUrl: string,
  serviceCode: string,
  languageCode: string,
  translationKey: string,
  options?: Record<string, unknown>,
  languagePrefix = ''
): void {
  if (typeof fetch === 'undefined' || !translationKey) return;
  const lang = (languageCode || 'en').trim().toLowerCase();
  const dedupeKey = `${serviceCode}::${lang}::${translationKey}`;
  if (REPORTED_MISSING_KEYS.has(dedupeKey)) return;
  REPORTED_MISSING_KEYS.add(dedupeKey);

  const prefix = languagePrefix ? `/${languagePrefix.replace(/^\/+|\/+$/g, '')}` : '';
  const url = `${normalizeGateway(gatewayUrl)}${prefix}/api/I18nTranslations/RecordMissing`;
  const paramNames = extractMissingParamNames(options);

  try {
    void fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceCode,
        languageCode: lang,
        translationKey,
        paramNames,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore background telemetry failures
  }
}

/**
 * Builds an i18next-http-backend compatible loadPath + custom request adapter that:
 *  1) Loads service-scoped translations straight from LanguageDB via API_Language
 *  2) Falls back ONLY to embedded fa / en dictionaries when offline or missing in base mode
 *  3) Supports strict missing error mode (plain vs parameterized markers)
 */
export function createSqlI18nextBackendConfig(opts: SqlI18nextBackendOptions) {
  const prefix = opts.languagePrefix ? `/${opts.languagePrefix.replace(/^\/+|\/+$/g, '')}` : '';
  const strictKey = opts.strictStorageKey || 'sb_i18n_strict_missing';

  return {
    loadPath: (lngs: string | string[]) => {
      const lng = Array.isArray(lngs) ? lngs[0] : lngs;
      const mode = isStrictMissingI18nMode(strictKey) ? 'strict' : 'fallback';
      const gw = normalizeGateway(opts.getGatewayUrl());
      const v = opts.appVersion ? `&v=${encodeURIComponent(opts.appVersion)}` : '';
      return `${gw}${prefix}/api/I18nTranslations/I18nextBundle?serviceCode=${encodeURIComponent(opts.serviceCode)}&languageCode=${encodeURIComponent(lng)}&mode=${mode}&includeShared=true${v}`;
    },
    request: async (
      _options: unknown,
      url: string,
      _payload: unknown,
      callback: (err: unknown, res: { status: number; data: string }) => void
    ) => {
      const langMatch = /[?&]languageCode=([^&]+)/i.exec(url);
      const lng = langMatch ? decodeURIComponent(langMatch[1]).toLowerCase() : 'fa';
      const fallbackMap = lng === 'fa' ? opts.fallbackFa : lng === 'en' ? opts.fallbackEn : undefined;
      const strict = isStrictMissingI18nMode(strictKey);

      try {
        const res = await fetch(url, { headers: { Accept: 'application/json' } });
        if (res.ok) {
          const remoteJson = (await res.json()) as Record<string, string>;
          const merged =
            !strict && fallbackMap
              ? { ...fallbackMap, ...remoteJson }
              : remoteJson;
          callback(null, { status: 200, data: JSON.stringify(merged) });
          return;
        }
      } catch {
        // Fall through to embedded fa / en fallback below
      }

      if (fallbackMap && Object.keys(fallbackMap).length > 0) {
        callback(null, { status: 200, data: JSON.stringify(fallbackMap) });
        return;
      }

      callback(null, { status: 404, data: '{}' });
    },
  };
}
