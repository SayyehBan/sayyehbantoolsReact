import { extractI18nPlaceholders } from '../i18n/sqlI18next';

export type AiLocalizeFn = (
  key: string,
  fallbackFa: string,
  fallbackEn: string,
  vars?: Record<string, string | number>
) => string;

function resolveAiText(
  localize: AiLocalizeFn | undefined,
  uiLanguage: string | undefined,
  key: string,
  fallbackFa: string,
  fallbackEn: string,
  vars?: Record<string, string | number>
): string {
  if (localize) {
    return localize(key, fallbackFa, fallbackEn, vars);
  }
  const lang = (uiLanguage || (typeof navigator !== 'undefined' ? navigator.language : 'en') || 'en')
    .trim()
    .toLowerCase();
  const template = lang.startsWith('fa') ? fallbackFa : fallbackEn;
  if (!vars) return template;
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`\\{\\{\\s*${k}\\s*\\}\\}`, 'g'), String(v)),
    template
  );
}

function hasPersianChars(value?: string | null): boolean {
  return Boolean(value && /[\u0600-\u06FF]/.test(value));
}

const UTF8_JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  Accept: 'application/json; charset=utf-8',
};

const UTF8_ACCEPT_HEADERS: Record<string, string> = {
  Accept: 'application/json; charset=utf-8',
};

export type AiProviderType = 'gemini' | 'openai' | 'grok' | 'deepseek' | 'ollama' | 'unsloth' | 'custom';
export type AiAuthMode = 'ApiKey' | 'BearerToken' | 'None';

export interface AiProviderPreset {
  type: AiProviderType;
  label: string;
  shortLabel: string;
  defaultBaseUrl: string;
  defaultModel: string;
  suggestedModels: string[];
  defaultAuthMode: AiAuthMode;
  keyHint: string;
  requiresApiKey?: boolean;
}

export const AI_PROVIDER_PRESETS: Record<AiProviderType, AiProviderPreset> = {
  gemini: {
    type: 'gemini',
    label: 'Google Gemini',
    shortLabel: 'Gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3-flash-preview',
    suggestedModels: [
      'gemini-3-flash-preview',
      'gemini-3.1-flash-lite',
      'gemini-3.1-pro-preview',
      'gemini-2.5-flash',
    ],
    defaultAuthMode: 'ApiKey',
    keyHint: 'AIza... / AQ...',
  },
  openai: {
    type: 'openai',
    label: 'OpenAI ChatGPT',
    shortLabel: 'ChatGPT',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
    defaultAuthMode: 'BearerToken',
    keyHint: 'sk-...',
  },
  grok: {
    type: 'grok',
    label: 'xAI Grok',
    shortLabel: 'Grok',
    defaultBaseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-3-mini',
    suggestedModels: ['grok-3-mini', 'grok-3', 'grok-2-latest'],
    defaultAuthMode: 'BearerToken',
    keyHint: 'xai-...',
  },
  deepseek: {
    type: 'deepseek',
    label: 'DeepSeek',
    shortLabel: 'DeepSeek',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner'],
    defaultAuthMode: 'BearerToken',
    keyHint: 'sk-...',
    requiresApiKey: true,
  },
  ollama: {
    type: 'ollama',
    label: 'Ollama (Offline / Local)',
    shortLabel: 'Ollama',
    defaultBaseUrl: 'http://localhost:11434',
    defaultModel: 'llama3.1',
    suggestedModels: ['llama3.1', 'llama3.2', 'gemma3', 'qwen2.5', 'mistral', 'phi3'],
    defaultAuthMode: 'None',
    keyHint: 'No API Key required (Offline)',
    requiresApiKey: false,
  },
  unsloth: {
    type: 'unsloth',
    label: 'Unsloth Studio (Offline / Online)',
    shortLabel: 'Unsloth',
    defaultBaseUrl: 'http://127.0.0.1:8888/v1',
    defaultModel: 'unsloth/gemma-3-4b-it',
    suggestedModels: [
      'unsloth/gemma-3-4b-it',
      'unsloth/Qwen2.5-7B-Instruct',
      'unsloth/Llama-3.2-3B-Instruct',
      'unsloth/DeepSeek-R1-Distill-Qwen-7B',
    ],
    defaultAuthMode: 'BearerToken',
    keyHint: 'Optional Bearer Token (if Studio auth is enabled) or leave empty offline',
    requiresApiKey: false,
  },
  custom: {
    type: 'custom',
    label: 'Custom OpenAI-Compatible',
    shortLabel: 'Custom',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini'],
    defaultAuthMode: 'BearerToken',
    keyHint: 'API Key / Token',
    requiresApiKey: true,
  },
};

export interface AiAgentProfile {
  id: string;
  providerType: AiProviderType;
  displayName: string;
  accountLabel?: string;
  authMode: AiAuthMode;
  baseUrl: string;
  modelName: string;
  apiKey: string;
  isDefault?: boolean;
  lastStatus?: string;
  lastTestedAt?: string;
}

export interface AiTranslationInputItem {
  key: string;
  text: string;
  category?: string;
  defaultFa?: string;
  defaultEn?: string;
  serviceCodes?: string[];
  textByLang?: Record<string, string>;
}

export interface AiTranslatedEntryResult {
  key: string;
  languageCode: string;
  sourceText: string;
  translatedText: string;
  isParameterized: boolean;
  missingPlaceholders: string[];
  placeholderValid: boolean;
  category?: string;
  defaultFa?: string;
  defaultEn?: string;
  serviceCodes?: string[];
}

export interface AiConnectionTestResult {
  success: boolean;
  message: string;
  latencyMs: number;
  sample?: string;
}

export interface AiDirectTranslateOptions {
  sourceLanguage: string;
  targetLanguages: string[];
  items: AiTranslationInputItem[];
  customPrompt?: string;
  chunkSize?: number;
  gatewayUrl?: string;
  languagePrefix?: string;
  token?: string | null;
  fetcher?: typeof fetch;
  uiLanguage?: string;
  localize?: AiLocalizeFn;
  onProgress?: (info: { completedSteps: number; totalSteps: number; languageCode: string }) => void;
}

export interface OllamaDetectionResult {
  available: boolean;
  via: 'direct' | 'backend' | 'none';
  baseUrl: string;
  models: string[];
  message: string;
}

export interface UnslothDetectionResult {
  available: boolean;
  requiresAuth?: boolean;
  via: 'direct' | 'backend' | 'none';
  baseUrl: string;
  models: string[];
  message: string;
}

export interface AiDirectTranslateResult {
  success: boolean;
  providerType: AiProviderType;
  modelName: string;
  sourceLanguage: string;
  entries: AiTranslatedEntryResult[];
  warnings: string[];
}

export const DEFAULT_AI_PROFILES_STORAGE_KEY = 'sb_ai_agent_profiles_v1';

export function createAiProfile(
  providerType: AiProviderType = 'gemini',
  overrides: Partial<AiAgentProfile> = {}
): AiAgentProfile {
  const preset = AI_PROVIDER_PRESETS[providerType] || AI_PROVIDER_PRESETS.gemini;
  return {
    id: overrides.id || `ai_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    providerType: preset.type,
    displayName: overrides.displayName || preset.label,
    accountLabel: overrides.accountLabel || '',
    authMode: overrides.authMode || preset.defaultAuthMode,
    baseUrl: overrides.baseUrl || preset.defaultBaseUrl,
    modelName: overrides.modelName || preset.defaultModel,
    apiKey: overrides.apiKey || '',
    isDefault: overrides.isDefault ?? false,
    lastStatus: overrides.lastStatus,
    lastTestedAt: overrides.lastTestedAt,
  };
}

export function loadAiProfiles(storageKey = DEFAULT_AI_PROFILES_STORAGE_KEY): AiAgentProfile[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAiProfiles(
  profiles: AiAgentProfile[],
  storageKey = DEFAULT_AI_PROFILES_STORAGE_KEY
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(storageKey, JSON.stringify(profiles));
  } catch {
    // ignore quota errors
  }
}

export function resolveItemSourceText(
  item: AiTranslationInputItem,
  sourceLanguage: string
): string {
  const lang = (sourceLanguage || 'fa').trim().toLowerCase();
  const byLang = item.textByLang?.[lang];
  if (byLang && byLang.trim()) return byLang.trim();
  if (lang === 'fa' && item.defaultFa?.trim()) return item.defaultFa.trim();
  if (lang === 'en' && item.defaultEn?.trim()) return item.defaultEn.trim();
  if (item.text?.trim()) return item.text.trim();
  if (item.defaultEn?.trim()) return item.defaultEn.trim();
  if (item.defaultFa?.trim()) return item.defaultFa.trim();
  if (item.textByLang) {
    for (const val of Object.values(item.textByLang)) {
      if (val && val.trim()) return val.trim();
    }
  }
  return item.key;
}

export function parseStrictAiJsonDictionary(raw: string): Record<string, string> {
  let cleaned = (raw || '').trim();
  if (cleaned.startsWith('```')) {
    const firstNewLine = cleaned.indexOf('\n');
    if (firstNewLine > 0) cleaned = cleaned.slice(firstNewLine + 1);
    if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);
    cleaned = cleaned.trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  const parsed = JSON.parse(cleaned);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed)) {
    result[k] = typeof v === 'string' ? v : String(v ?? '');
  }
  return result;
}

function buildSystemPrompt(
  sourceLang: string,
  targetLang: string,
  customPrompt?: string
): string {
  const extra = (customPrompt || '').trim();
  const base =
    `You are a precise software & content localization engine. ` +
    `Automatically understand the source text in language '${sourceLang}' and process every value in the input JSON object into target language code '${targetLang}'. ` +
    `CRITICAL RULES: ` +
    `1) Return ONLY a valid raw UTF-8 JSON object with the exact same keys as the input. No markdown fences, no commentary, no explanations. ` +
    `2) Preserve ALL template placeholders such as {{name}}, {{count}}, {value}, %s, %d verbatim without translating or altering variable names. ` +
    `3) Keep brand/technical acronyms (API, SQL, JWT, URL, IP, CORS, JSON) natural and accurate. ` +
    `4) Output exact UTF-8 native script characters for target language '${targetLang}' without corrupting diacritics, RTL characters, or non-Latin glyphs.`;

  return extra
    ? `${base}\nHIGHEST PRIORITY USER INSTRUCTION (must override default semantic translation whenever applicable — e.g. if asked to transliterate/keep proper names or write phonetic equivalents instead of translating meanings): ${extra}`
    : base;
}

const sleepMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRateLimitRetry(
  fetcher: typeof fetch,
  url: string,
  init: RequestInit,
  maxRetries = 2
): Promise<Response> {
  let attempt = 0;
  while (true) {
    const res = await fetcher(url, init);
    if (res.status !== 429 || attempt >= maxRetries) {
      return res;
    }
    const retryAfter = Number(res.headers.get('retry-after') || '0');
    const delay = retryAfter > 0 ? Math.min(retryAfter * 1000, 6000) : 1500 * (attempt + 1);
    await sleepMs(delay);
    attempt++;
  }
}

export async function detectLocalOllama(opts?: {
  baseUrl?: string;
  gatewayUrl?: string;
  languagePrefix?: string;
  token?: string | null;
  fetcher?: typeof fetch;
  uiLanguage?: string;
  localize?: AiLocalizeFn;
}): Promise<OllamaDetectionResult> {
  const fetchFn = opts?.fetcher || fetch;
  const base = (opts?.baseUrl || AI_PROVIDER_PRESETS.ollama.defaultBaseUrl).trim().replace(/\/+$/, '');
  const loc = (key: string, fa: string, en: string, vars?: Record<string, string | number>) =>
    resolveAiText(opts?.localize, opts?.uiLanguage, key, fa, en, vars);

  // 1. Check direct connection on user machine (localhost:11434)
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 1800) : null;
    const res = await fetchFn(`${base}/api/tags`, {
      method: 'GET',
      headers: { ...UTF8_ACCEPT_HEADERS },
      signal: controller?.signal,
    });
    if (timer) clearTimeout(timer);
    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      const models: string[] = Array.isArray(json?.models)
        ? json.models.map((m: any) => String(m?.name || '').trim()).filter(Boolean)
        : [];
      return {
        available: true,
        via: 'direct',
        baseUrl: base,
        models: Array.from(new Set(models)),
        message:
          models.length > 0
            ? loc(
                'ai_agent_ollama_connected_models',
                'Ollama آفلاین متصل است ({{count}} مدل یافت شد)',
                'Offline Ollama connected ({{count}} model(s) found)',
                { count: models.length }
              )
            : loc(
                'ai_agent_ollama_connected_empty',
                'Ollama آفلاین متصل است ولی مدلی نصب نشده است.',
                'Offline Ollama is connected, but no models are installed.'
              ),
      };
    }
  } catch {
    // Fallback to API_Language backend if browser cannot connect directly
  }

  // 2. Check via API_Language backend (when Gateway is configured)
  if (opts?.gatewayUrl?.trim()) {
    try {
      const gw = opts.gatewayUrl.trim().replace(/\/+$/, '');
      const prefix = opts.languagePrefix ? `/${opts.languagePrefix.replace(/^\/+|\/+$/g, '')}` : '';
      const headers: Record<string, string> = { ...UTF8_ACCEPT_HEADERS };
      if (opts.token) {
        headers.Authorization = opts.token.startsWith('Bearer ') ? opts.token : `Bearer ${opts.token}`;
      }
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 2500) : null;
      const res = await fetchFn(
        `${gw}${prefix}/api/AiTranslation/OllamaStatus?baseUrl=${encodeURIComponent(base)}`,
        { method: 'GET', headers, signal: controller?.signal }
      );
      if (timer) clearTimeout(timer);
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.available) {
          const models: string[] = Array.isArray(data.models) ? data.models : [];
          const isFa = (opts?.uiLanguage || '').trim().toLowerCase().startsWith('fa');
          const serverMsg =
            data.message && (isFa || !hasPersianChars(data.message))
              ? data.message
              : loc(
                  'ai_agent_ollama_via_server',
                  'Ollama از طریق سرور در دسترس است ({{count}} مدل)',
                  'Ollama is available via server ({{count}} model(s))',
                  { count: models.length }
                );
          return {
            available: true,
            via: 'backend',
            baseUrl: data.baseUrl || base,
            models,
            message: serverMsg,
          };
        }
      }
    } catch {
      // ignore backend probe failure
    }
  }

  return {
    available: false,
    via: 'none',
    baseUrl: base,
    models: [],
    message: loc(
      'ai_agent_ollama_unavailable',
      'سرویس آفلاین Ollama در دسترس نیست.',
      'Offline Ollama service is unavailable.'
    ),
  };
}

/**
 * Probes Unsloth Studio / OpenAI-compatible local or remote server (/v1/models),
 * falling back to API_Language backend proxy (/api/AiTranslation/UnslothStatus) if needed.
 */
export async function detectLocalUnsloth(opts?: {
  baseUrl?: string;
  apiKey?: string;
  gatewayUrl?: string;
  languagePrefix?: string;
  token?: string | null;
  fetcher?: typeof fetch;
  uiLanguage?: string;
  localize?: AiLocalizeFn;
}): Promise<UnslothDetectionResult> {
  const fetchFn = opts?.fetcher ?? fetch;
  const base = (opts?.baseUrl || AI_PROVIDER_PRESETS.unsloth.defaultBaseUrl).trim().replace(/\/+$/, '');
  const loc = (key: string, fa: string, en: string, vars?: Record<string, string | number>) =>
    resolveAiText(opts?.localize, opts?.uiLanguage, key, fa, en, vars);

  const modelsEndpoint = base.toLowerCase().endsWith('/v1')
    ? `${base}/models`
    : `${base}/v1/models`;

  let requiresAuth = false;
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 1800) : null;
    const reqHeaders: Record<string, string> = { Accept: 'application/json' };
    if (opts?.apiKey?.trim()) {
      reqHeaders.Authorization = `Bearer ${opts.apiKey.trim()}`;
    }
    const res = await fetchFn(modelsEndpoint, {
      method: 'GET',
      headers: reqHeaders,
      signal: controller?.signal,
    });
    if (timer) clearTimeout(timer);
    if (res.status === 401 || res.status === 403) {
      requiresAuth = true;
    } else if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
      const models: string[] = list
        .map((m: any) => String(m?.id || m?.name || m || '').trim())
        .filter(Boolean);
      return {
        available: true,
        requiresAuth: false,
        via: 'direct',
        baseUrl: base,
        models,
        message: loc(
          'ai_agent_unsloth_direct_ok',
          'Unsloth در دسترس است ({{count}} مدل)',
          'Unsloth is available ({{count}} model(s))',
          { count: models.length }
        ),
      };
    }
  } catch {
    // ignore browser CORS/network error and probe backend
  }

  if (opts?.gatewayUrl?.trim()) {
    try {
      const gw = opts.gatewayUrl.trim().replace(/\/+$/, '');
      const prefix = opts.languagePrefix
        ? `/${opts.languagePrefix.replace(/^\/+|\/+$/g, '')}`
        : '';
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (opts.token) {
        headers.Authorization = opts.token.startsWith('Bearer ') ? opts.token : `Bearer ${opts.token}`;
      }
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 2500) : null;
      const res = await fetchFn(
        `${gw}${prefix}/api/AiTranslation/UnslothStatus?baseUrl=${encodeURIComponent(base)}`,
        { method: 'GET', headers, signal: controller?.signal }
      );
      if (timer) clearTimeout(timer);
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.available) {
          const models: string[] = Array.isArray(data.models) ? data.models : [];
          return {
            available: true,
            requiresAuth: Boolean(data.requiresAuth ?? requiresAuth),
            via: 'backend',
            baseUrl: data.baseUrl || base,
            models,
            message: loc(
              'ai_agent_unsloth_via_server',
              'Unsloth از طریق سرور آماده است ({{count}} مدل)',
              'Unsloth is ready via server ({{count}} model(s))',
              { count: models.length }
            ),
          };
        }
        if (data?.requiresAuth) {
          requiresAuth = true;
        }
      }
    } catch {
      // ignore backend probe failure
    }
  }

  return {
    available: false,
    requiresAuth,
    via: 'none',
    baseUrl: base,
    models: [],
    message: requiresAuth
      ? loc(
          'ai_agent_unsloth_auth_required',
          'سرویس Unsloth اجرا است ولی نیاز به توکن دسترسی دارد.',
          'Unsloth service is running but requires an access token.'
        )
      : loc(
          'ai_agent_unsloth_unavailable',
          'سرویس Unsloth در دسترس نیست.',
          'Unsloth service is unavailable.'
        ),
  };
}

async function callDirectAiProvider(
  profile: AiAgentProfile,
  sourceLang: string,
  targetLang: string,
  inputDict: Record<string, string>,
  customPrompt?: string,
  fetcher: typeof fetch = fetch,
  backendFallback?: { gatewayUrl?: string; languagePrefix?: string; token?: string | null },
  uiLanguage?: string,
  localize?: AiLocalizeFn
): Promise<Record<string, string>> {
  const preset = AI_PROVIDER_PRESETS[profile.providerType] || AI_PROVIDER_PRESETS.gemini;
  const loc = (key: string, fa: string, en: string, vars?: Record<string, string | number>) =>
    resolveAiText(localize, uiLanguage, key, fa, en, vars);
  const secret = (profile.apiKey || '').trim();
  if (preset.requiresApiKey !== false && !secret) {
    throw new Error(
      loc(
        'ai_agent_err_api_key_required',
        'کلید API یا توکن اتصال هوش مصنوعی وارد نشده است.',
        'API key or token for the AI connection is required.'
      )
    );
  }

  const baseUrl = (profile.baseUrl || preset.defaultBaseUrl).trim().replace(/\/+$/, '');
  const modelName = (profile.modelName || preset.defaultModel).trim();
  const systemInstruction = buildSystemPrompt(sourceLang, targetLang, customPrompt);
  const inputJson = JSON.stringify(inputDict);

  if (profile.providerType === 'ollama') {
    try {
      const endpoint = `${baseUrl}/api/chat`;
      const res = await fetcher(endpoint, {
        method: 'POST',
        headers: { ...UTF8_JSON_HEADERS },
        body: JSON.stringify({
          model: modelName,
          stream: false,
          format: 'json',
          options: { temperature: 0.1 },
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: inputJson },
          ],
        }),
      });
      const text = await res.text();
      if (!res.ok) {
        throw new Error(`Ollama HTTP ${res.status}: ${text.slice(0, 240)}`);
      }
      const json = JSON.parse(text);
      const rawContent = json?.message?.content || json?.response || '{}';
      return parseStrictAiJsonDictionary(rawContent);
    } catch (directErr: any) {
      if (backendFallback?.gatewayUrl?.trim()) {
        const gw = backendFallback.gatewayUrl.trim().replace(/\/+$/, '');
        const prefix = backendFallback.languagePrefix
          ? `/${backendFallback.languagePrefix.replace(/^\/+|\/+$/g, '')}`
          : '';
        const headers: Record<string, string> = {
          ...UTF8_JSON_HEADERS,
        };
        if (backendFallback.token) {
          headers.Authorization = backendFallback.token.startsWith('Bearer ')
            ? backendFallback.token
            : `Bearer ${backendFallback.token}`;
        }
        const manualItems = Object.entries(inputDict).map(([k, v]) => ({
          translationKey: k,
          text: v,
          defaultFa: sourceLang === 'fa' ? v : undefined,
          defaultEn: sourceLang === 'en' ? v : undefined,
        }));
        const res = await fetcher(`${gw}${prefix}/api/AiTranslation/BulkTranslate`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            providerType: 'ollama',
            baseUrl,
            modelName,
            sourceLanguage: sourceLang,
            targetLanguageCodes: [targetLang],
            manualItems,
            customPrompt,
            saveToDatabase: false,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.message || directErr?.message || `Ollama Proxy HTTP ${res.status}`);
        }
        const dict: Record<string, string> = {};
        for (const entry of Array.isArray(data?.entries) ? data.entries : []) {
          if (entry?.translationKey && entry?.translatedText) {
            dict[entry.translationKey] = entry.translatedText;
          }
        }
        return dict;
      }
      throw directErr;
    }
  }

  if (profile.providerType === 'gemini') {
    const endpoint = `${baseUrl}/models/${encodeURIComponent(modelName)}:generateContent`;
    const headers: Record<string, string> = { ...UTF8_JSON_HEADERS };
    if (profile.authMode === 'BearerToken') {
      headers.Authorization = `Bearer ${secret}`;
    } else {
      headers['x-goog-api-key'] = secret;
    }

    const res = await fetchWithRateLimitRetry(fetcher, endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: inputJson }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });

    const text = await res.text();
    if (!res.ok) {
      const quotaHint =
        res.status === 429
          ? loc(
              'ai_agent_err_gemini_quota',
              ' (سهمیه/محدودیت نرخ این مدل پر شده یا در پلن رایگان صفر است؛ مدل‌های gemini-3-flash-preview یا gemini-3.1-flash-lite را امتحان کنید)',
              ' (Quota/rate limit reached or zero on free tier; try gemini-3-flash-preview or gemini-3.1-flash-lite)'
            )
          : '';
      throw new Error(`Gemini HTTP ${res.status}${quotaHint}: ${text.slice(0, 240)}`);
    }
    const json = JSON.parse(text);
    const rawContent = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    return parseStrictAiJsonDictionary(rawContent);
  }

  // OpenAI (ChatGPT), xAI (Grok), DeepSeek, Unsloth, and Custom OpenAI-compatible
  const endpoint = baseUrl.toLowerCase().endsWith('/chat/completions')
    ? baseUrl
    : profile.providerType === 'unsloth' && !baseUrl.toLowerCase().endsWith('/v1')
      ? `${baseUrl}/v1/chat/completions`
      : `${baseUrl}/chat/completions`;

  const reqHeaders: Record<string, string> = { ...UTF8_JSON_HEADERS };
  if (secret && secret !== 'unsloth-local') {
    reqHeaders.Authorization = `Bearer ${secret}`;
  }

  try {
    const res = await fetchWithRateLimitRetry(fetcher, endpoint, {
      method: 'POST',
      headers: reqHeaders,
      body: JSON.stringify({
        model: modelName,
        temperature: 0.1,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: inputJson },
        ],
      }),
    });

    const text = await res.text();
    if (!res.ok) {
      throw new Error(`${preset.shortLabel} HTTP ${res.status}: ${text.slice(0, 240)}`);
    }
    const json = JSON.parse(text);
    const rawContent = json?.choices?.[0]?.message?.content || '{}';
    return parseStrictAiJsonDictionary(rawContent);
  } catch (directErr: any) {
    if (profile.providerType === 'unsloth' && backendFallback?.gatewayUrl?.trim()) {
      const gw = backendFallback.gatewayUrl.trim().replace(/\/+$/, '');
      const prefix = backendFallback.languagePrefix
        ? `/${backendFallback.languagePrefix.replace(/^\/+|\/+$/g, '')}`
        : '';
      const headers: Record<string, string> = { ...UTF8_JSON_HEADERS };
      if (backendFallback.token) {
        headers.Authorization = backendFallback.token.startsWith('Bearer ')
          ? backendFallback.token
          : `Bearer ${backendFallback.token}`;
      }
      const manualItems = Object.entries(inputDict).map(([k, v]) => ({
        translationKey: k,
        text: v,
        defaultFa: sourceLang === 'fa' ? v : undefined,
        defaultEn: sourceLang === 'en' ? v : undefined,
      }));
      const res = await fetcher(`${gw}${prefix}/api/AiTranslation/BulkTranslate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          providerType: 'unsloth',
          baseUrl,
          apiKey: secret || undefined,
          modelName,
          sourceLanguage: sourceLang,
          targetLanguageCodes: [targetLang],
          manualItems,
          customPrompt,
          saveToDatabase: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || directErr?.message || `Unsloth Proxy HTTP ${res.status}`);
      }
      const dict: Record<string, string> = {};
      for (const entry of Array.isArray(data?.entries) ? data.entries : []) {
        if (entry?.translationKey && entry?.translatedText) {
          dict[entry.translationKey] = entry.translatedText;
        }
      }
      return dict;
    }
    throw directErr;
  }
}

export async function testAiConnection(
  profile: AiAgentProfile,
  fetcher: typeof fetch = fetch,
  backendFallback?: { gatewayUrl?: string; languagePrefix?: string; token?: string | null },
  opts?: { uiLanguage?: string; localize?: AiLocalizeFn }
): Promise<AiConnectionTestResult> {
  const started = Date.now();
  const loc = (key: string, fa: string, en: string, vars?: Record<string, string | number>) =>
    resolveAiText(opts?.localize, opts?.uiLanguage, key, fa, en, vars);
  try {
    const out = await callDirectAiProvider(
      profile,
      'en',
      'fa',
      { health_ping: 'Welcome {{user}}' },
      undefined,
      fetcher,
      backendFallback,
      opts?.uiLanguage,
      opts?.localize
    );
    const sample = out.health_ping || '';
    const ok = Boolean(sample.trim());
    const preset = AI_PROVIDER_PRESETS[profile.providerType] || AI_PROVIDER_PRESETS.gemini;
    return {
      success: ok,
      sample,
      latencyMs: Date.now() - started,
      message: ok
        ? loc(
            'ai_agent_test_ok',
            'اتصال مستقیم به {{provider}} ({{model}}) برقرار شد — نمونه: {{sample}}',
            'Direct connection to {{provider}} ({{model}}) established — sample: {{sample}}',
            { provider: preset.shortLabel, model: profile.modelName, sample }
          )
        : loc(
            'ai_agent_test_invalid',
            'پاسخ معتبری از {{provider}} دریافت نشد.',
            'No valid response received from {{provider}}.',
            { provider: preset.shortLabel }
          ),
    };
  } catch (err: any) {
    return {
      success: false,
      latencyMs: Date.now() - started,
      message:
        err?.message ||
        loc(
          'ai_agent_test_error',
          'خطا در برقراری ارتباط مستقیم با هوش مصنوعی.',
          'Failed to establish direct connection to AI.'
        ),
    };
  }
}

export async function translateItemsDirect(
  profile: AiAgentProfile,
  options: AiDirectTranslateOptions
): Promise<AiDirectTranslateResult> {
  const sourceLang = (options.sourceLanguage || 'fa').trim().toLowerCase();
  const targets = Array.from(
    new Set(
      (options.targetLanguages || [])
        .map((c) => c.trim().toLowerCase())
        .filter((c) => Boolean(c) && c !== sourceLang)
    )
  );
  const items = (options.items || []).filter((i) => Boolean(i.key?.trim()));
  const chunkSize = Math.max(1, Math.min(options.chunkSize || 30, 60));
  const warnings: string[] = [];
  const entries: AiTranslatedEntryResult[] = [];
  const loc = (key: string, fa: string, en: string, vars?: Record<string, string | number>) =>
    resolveAiText(options.localize, options.uiLanguage, key, fa, en, vars);

  if (targets.length === 0) {
    throw new Error(
      loc(
        'ai_agent_err_select_diff_targets',
        'حداقل یک زبان مقصد متفاوت از زبان مبدأ انتخاب کنید.',
        'Please select at least one target language different from the source language.'
      )
    );
  }
  if (items.length === 0) {
    throw new Error(
      loc(
        'ai_agent_err_select_items',
        'حداقل یک مورد برای ترجمه انتخاب یا وارد کنید.',
        'Please select or enter at least one item to translate.'
      )
    );
  }

  const totalChunks = Math.ceil(items.length / chunkSize);
  const totalSteps = targets.length * totalChunks;
  let completedSteps = 0;

  for (const targetLang of targets) {
    for (let idx = 0; idx < items.length; idx += chunkSize) {
      const slice = items.slice(idx, idx + chunkSize);
      const inputDict: Record<string, string> = {};
      const sourceByKey = new Map<string, { sourceText: string; item: AiTranslationInputItem }>();

      for (const item of slice) {
        const src = resolveItemSourceText(item, sourceLang);
        inputDict[item.key] = src;
        sourceByKey.set(item.key, { sourceText: src, item });
      }

      try {
        const translatedMap = await callDirectAiProvider(
          profile,
          sourceLang,
          targetLang,
          inputDict,
          options.customPrompt,
          options.fetcher,
          {
            gatewayUrl: options.gatewayUrl,
            languagePrefix: options.languagePrefix,
            token: options.token,
          },
          options.uiLanguage,
          options.localize
        );

        for (const item of slice) {
          const meta = sourceByKey.get(item.key)!;
          const translatedText = (translatedMap[item.key] || '').trim();
          if (!translatedText) {
            warnings.push(
              loc(
                'ai_agent_warn_key_untranslated',
                "کلید '{{key}}' برای زبان '{{lang}}' ترجمه نشد.",
                "Key '{{key}}' was not translated for language '{{lang}}'.",
                { key: item.key, lang: targetLang }
              )
            );
            continue;
          }

          const expectedParams = extractI18nPlaceholders(meta.sourceText);
          const actualParams = extractI18nPlaceholders(translatedText);
          const actualLower = new Set(actualParams.map((p) => p.toLowerCase()));
          const missingPlaceholders = expectedParams.filter(
            (p) => !actualLower.has(p.toLowerCase())
          );

          entries.push({
            key: item.key,
            languageCode: targetLang,
            sourceText: meta.sourceText,
            translatedText,
            isParameterized: expectedParams.length > 0,
            missingPlaceholders,
            placeholderValid: missingPlaceholders.length === 0,
            category: item.category,
            defaultFa: item.defaultFa || (sourceLang === 'fa' ? meta.sourceText : undefined),
            defaultEn: item.defaultEn || (sourceLang === 'en' ? meta.sourceText : undefined),
            serviceCodes: item.serviceCodes,
          });
        }
      } catch (err: any) {
        const errText =
          err?.message ||
          loc('ai_agent_err_unknown', 'خطای نامشخص', 'Unknown error');
        warnings.push(
          loc(
            'ai_agent_warn_lang_error',
            'خطا در ترجمه زبان [{{lang}}]: {{error}}',
            'Error translating language [{{lang}}]: {{error}}',
            { lang: targetLang, error: errText }
          )
        );
      }

      completedSteps++;
      options.onProgress?.({ completedSteps, totalSteps, languageCode: targetLang });
      if (completedSteps < totalSteps) {
        await sleepMs(350);
      }
    }
  }

  return {
    success: entries.length > 0,
    providerType: profile.providerType,
    modelName: profile.modelName,
    sourceLanguage: sourceLang,
    entries,
    warnings,
  };
}

export interface SaveAiTranslationsToLanguageDbOptions {
  gatewayUrl: string;
  serviceCode: string;
  entries: AiTranslatedEntryResult[];
  context: {
    sourceLanguage: string;
    providerType: AiProviderType;
    modelName: string;
    isApproved?: boolean;
    applyToAllSharedServices?: boolean;
  };
  languagePrefix?: string;
  token?: string | null;
  fetcher?: typeof fetch;
  uiLanguage?: string;
  localize?: AiLocalizeFn;
}

/**
 * Shared helper that persists AiTranslationAgent entries directly into API_Language BulkUpsert.
 * Defaults to pending approval (`isApproved: false`) so translations can be verified before locking.
 */
export async function saveAiTranslationsToLanguageDb(
  opts: SaveAiTranslationsToLanguageDbOptions
): Promise<{ savedCount: number; message: string }> {
  const base = (opts.gatewayUrl || '').trim().replace(/\/+$/, '');
  const prefix = opts.languagePrefix ? `/${opts.languagePrefix.replace(/^\/+|\/+$/g, '')}` : '';
  const url = `${base}${prefix}/api/I18nTranslations/BulkUpsert`;
  const loc = (key: string, fa: string, en: string, vars?: Record<string, string | number>) =>
    resolveAiText(opts.localize, opts.uiLanguage, key, fa, en, vars);
  const isFa = (opts.uiLanguage || '').trim().toLowerCase().startsWith('fa');

  const isApproved = opts.context.isApproved ?? false;
  const shareAll = opts.context.applyToAllSharedServices ?? false;

  const items = opts.entries.map((e) => {
    const baseServices = e.serviceCodes?.length ? e.serviceCodes : [opts.serviceCode];
    const serviceCodes = shareAll
      ? Array.from(new Set([...baseServices, 'sayyehbantools']))
      : baseServices;
    return {
      translationKey: e.key,
      category: e.category || 'general',
      defaultFa: e.defaultFa || (opts.context.sourceLanguage === 'fa' ? e.sourceText : ''),
      defaultEn: e.defaultEn || (opts.context.sourceLanguage === 'en' ? e.sourceText : ''),
      languageCode: e.languageCode,
      translatedText: e.translatedText,
      sourceType: `DirectAgent:${opts.context.providerType}`,
      aiProviderName: `${opts.context.providerType}:${opts.context.modelName}`,
      isApproved,
      serviceCodes,
    };
  });

  const headers: Record<string, string> = {
    ...UTF8_JSON_HEADERS,
  };
  if (opts.token) {
    headers.Authorization = opts.token.startsWith('Bearer ') ? opts.token : `Bearer ${opts.token}`;
  }

  const fetchFn = opts.fetcher || fetch;
  const chunkSize = 250;
  let totalSaved = 0;
  let lastMessage = loc(
    'ai_agent_saved_languagedb',
    '{{count}} ترجمه در LanguageDB ذخیره شد.',
    '{{count}} translation(s) saved to LanguageDB.',
    { count: items.length }
  );

  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const res = await fetchFn(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ items: chunk }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || data?.Message || `HTTP ${res.status}`);
    }
    totalSaved += data?.affectedCount ?? chunk.length;
    const serverMsg = data?.message?.message;
    if (serverMsg && (isFa || !hasPersianChars(serverMsg))) {
      lastMessage = serverMsg;
    }
  }

  return {
    savedCount: totalSaved,
    message: lastMessage,
  };
}

/**
 * Loads translation keys for a service from API_Language so any React site can populate AiTranslationAgent.
 */
export async function fetchLanguageDbKeysForAgent(opts: {
  gatewayUrl: string;
  serviceCode?: string;
  languageCode?: string;
  onlyMissing?: boolean;
  search?: string;
  pageSize?: number;
  languagePrefix?: string;
  token?: string | null;
  fetcher?: typeof fetch;
}): Promise<AiTranslationInputItem[]> {
  const base = (opts.gatewayUrl || '').trim().replace(/\/+$/, '');
  const prefix = opts.languagePrefix ? `/${opts.languagePrefix.replace(/^\/+|\/+$/g, '')}` : '';
  const qs = new URLSearchParams({
    languageCode: opts.languageCode || 'en',
    onlyMissing: String(Boolean(opts.onlyMissing)),
    pageNumber: '1',
    pageSize: String(opts.pageSize || 100),
  });
  if (opts.serviceCode && opts.serviceCode !== 'all') qs.set('serviceCode', opts.serviceCode);
  if (opts.search?.trim()) qs.set('search', opts.search.trim());

  const headers: Record<string, string> = { ...UTF8_ACCEPT_HEADERS };
  if (opts.token) {
    headers.Authorization = opts.token.startsWith('Bearer ') ? opts.token : `Bearer ${opts.token}`;
  }

  const res = await (opts.fetcher || fetch)(`${base}${prefix}/api/I18nTranslations/KeysPaged?${qs.toString()}`, {
    headers,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const fetchedLang = (opts.languageCode || 'en').trim().toLowerCase();
  const rows: any[] = Array.isArray(data?.items) ? data.items : [];
  return rows.map((r) => ({
    key: r.translationKey,
    category: r.category || 'general',
    text: r.defaultFa || r.defaultEn || r.translationKey,
    defaultFa: r.defaultFa || '',
    defaultEn: r.defaultEn || '',
    serviceCodes: r.serviceCodes || [],
    textByLang: {
      ...(r.defaultFa ? { fa: r.defaultFa } : {}),
      ...(r.defaultEn ? { en: r.defaultEn } : {}),
      ...(r.translatedText ? { [fetchedLang]: r.translatedText } : {}),
    },
  }));
}
