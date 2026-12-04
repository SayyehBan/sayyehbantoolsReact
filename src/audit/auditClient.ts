import { getSayehBanDiagnostics } from '../diagnostics/diagnosticsClient';
import {
  AuditApprovalStatus,
  AuditClientConfig,
  AuditEndpointsConfig,
  AuditImportanceLevel,
  AuditLogApprovalRequest,
  AuditLogApprovalResult,
  AuditLogIpSummaryResponse,
  AuditLogPagedQuery,
  AuditLogPagedResult,
  AuditLogRecordResult,
  EntityHistoryApprovalRequest,
  EntityHistoryEndpointsConfig,
  EntityHistoryIpSummaryResponse,
  EntityHistoryPagedQuery,
  EntityHistoryPagedResult,
  EntityHistoryRecordInput,
  ImportantActionInput,
} from './types';

const DEFAULT_ENDPOINTS: Required<AuditEndpointsConfig> = {
  recordImportantAction: 'api/AuditLogs/RecordImportantAction',
  getPaged: 'api/AuditLogs/GetPaged',
  getByIpSummary: 'api/AuditLogs/GetByIpSummary',
  setApproval: 'api/AuditLogs/SetApproval',
};

export function isImportantAuditLevel(level: number | null | undefined): boolean {
  return typeof level === 'number' && level >= AuditImportanceLevel.Important;
}

export function detectBrowserSummary(userAgent?: string | null): {
  browser: string;
  os: string;
  deviceType: string;
} {
  const ua = userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (!ua) return { browser: 'Unknown', os: 'Unknown', deviceType: 'Desktop' };

  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/i.test(ua)
      ? 'Opera'
      : /Chrome\//i.test(ua)
        ? 'Chrome'
        : /Firefox\//i.test(ua)
          ? 'Firefox'
          : /Safari\//i.test(ua) && !/Chrome\//i.test(ua)
            ? 'Safari'
            : 'Browser';

  const os = /Windows NT 10/i.test(ua)
    ? 'Windows 10/11'
    : /Windows/i.test(ua)
      ? 'Windows'
      : /Android/i.test(ua)
        ? 'Android'
        : /iPhone|iPad/i.test(ua)
          ? 'iOS'
          : /Mac OS X/i.test(ua)
            ? 'macOS'
            : /Linux/i.test(ua)
              ? 'Linux'
              : 'Unknown';

  const deviceType = /Mobile|Android|iPhone/i.test(ua)
    ? 'Mobile'
    : /Tablet|iPad/i.test(ua)
      ? 'Tablet'
      : 'Desktop';

  return { browser, os, deviceType };
}

function resolveBaseUrl(cfg: AuditClientConfig): string {
  const raw =
    typeof cfg.apiBaseUrl === 'function' ? cfg.apiBaseUrl() : cfg.apiBaseUrl || '';
  return String(raw).trim().replace(/\/+$/, '');
}

function buildEndpointUrl(
  cfg: AuditClientConfig,
  endpointKey: keyof AuditEndpointsConfig,
  query?: Record<string, string | number | boolean | null | undefined>
): string {
  const base = resolveBaseUrl(cfg);
  const rel = (cfg.endpoints?.[endpointKey] || DEFAULT_ENDPOINTS[endpointKey]).replace(
    /^\/+/,
    ''
  );
  const full = base ? `${base}/${rel}` : `/${rel}`;
  if (!query) return full;

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return qs ? `${full}?${qs}` : full;
}

function buildHeaders(cfg: AuditClientConfig, hasBody: boolean): Record<string, string> {
  const token = typeof cfg.token === 'function' ? cfg.token() : cfg.token;
  const actor = cfg.getActor?.();
  const lang =
    cfg.getLanguageCode?.() ||
    (typeof document !== 'undefined' && document.documentElement?.lang) ||
    (typeof localStorage !== 'undefined' && localStorage.getItem('i18nextLng')) ||
    'fa';

  const hdrs: Record<string, string> = {
    Accept: 'application/json',
    'X-Client-Platform': 'Web',
    'X-Client-Language': lang,
    ...(cfg.headers || {}),
  };

  if (actor?.userName) hdrs['X-Actor-Name'] = actor.userName;
  if (actor?.userId) hdrs['X-User-Id'] = actor.userId;
  if (typeof Intl !== 'undefined') {
    try {
      hdrs['X-Client-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      // ignore
    }
  }
  if (token) {
    hdrs.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  if (hasBody) {
    hdrs['Content-Type'] = 'application/json';
  }
  return hdrs;
}

async function requestAuditJson<T>(
  cfg: AuditClientConfig,
  endpointKey: keyof AuditEndpointsConfig,
  options?: {
    method?: 'GET' | 'POST';
    query?: Record<string, string | number | boolean | null | undefined>;
    body?: unknown;
  }
): Promise<T> {
  const fetchFn = cfg.fetcher || globalThis.fetch;
  if (!fetchFn) throw new Error('Fetch API is not available.');

  const url = buildEndpointUrl(cfg, endpointKey, options?.query);
  const hasBody = options?.body !== undefined;
  const res = await fetchFn(url, {
    method: options?.method || 'GET',
    headers: buildHeaders(cfg, hasBody),
    body: hasBody ? JSON.stringify(options?.body) : undefined,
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
      (parsed && (parsed.message || parsed.Message || parsed.title)) ||
      (typeof parsed === 'string' && parsed) ||
      `HTTP ${res.status}`;
    const err = new Error(errMsg) as Error & { status?: number; data?: unknown };
    err.status = res.status;
    err.data = parsed;
    throw err;
  }

  return parsed as T;
}

export function buildAuditContextHeaders(cfg: AuditClientConfig): Record<string, string> {
  return buildHeaders(cfg, false);
}

export async function recordImportantActionWithConfig(
  cfg: AuditClientConfig,
  input: ImportantActionInput
): Promise<AuditLogRecordResult> {
  const importance = input.importanceLevel ?? AuditImportanceLevel.Important;
  if (!isImportantAuditLevel(importance)) {
    return {
      auditId: 0,
      code: 204,
      message: 'Non-important events are filtered out from audit history.',
    };
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : undefined;
  const { browser, os, deviceType } = detectBrowserSummary(ua);
  const actor = cfg.getActor?.();
  const lang =
    input.languageCode ||
    cfg.getLanguageCode?.() ||
    (typeof document !== 'undefined' && document.documentElement?.lang) ||
    'fa';
  const reqPath =
    input.requestPath ||
    (typeof window !== 'undefined' && window.location ? window.location.pathname : undefined);

  const payload = {
    serviceCode: input.serviceCode || cfg.serviceCode || 'SayehBanUI',
    importanceLevel: importance,
    actionType: input.actionType,
    entityType: input.entityType,
    entityKey: input.entityKey,
    summary: input.summary,
    beforeStateJson:
      input.beforeState !== undefined ? JSON.stringify(input.beforeState) : undefined,
    afterStateJson:
      input.afterState !== undefined ? JSON.stringify(input.afterState) : undefined,
    metadataJson:
      input.metadata !== undefined ? JSON.stringify(input.metadata) : undefined,
    actorUserId: input.actorUserId ?? actor?.userId ?? undefined,
    actorUserName: input.actorUserName ?? actor?.userName ?? undefined,
    clientIp: input.clientIp ?? undefined,
    localIp: input.localIp ?? undefined,
    countryCode: input.countryCode ?? undefined,
    countryName: input.countryName ?? undefined,
    city: input.city ?? undefined,
    userAgent: ua,
    browser,
    os,
    deviceType,
    clientPlatform: 'Web',
    languageCode: lang,
    requestPath: reqPath,
    httpMethod: input.httpMethod ?? 'POST',
    requiresApproval: input.requiresApproval ?? true,
    isApproved: input.isApproved ?? false,
    approvedBy: input.approvedBy ?? undefined,
    approvalNote: input.approvalNote ?? undefined,
  };

  if (cfg.forwardToDiagnostics !== false) {
    try {
      const diag = getSayehBanDiagnostics();
      diag?.captureInfo?.(`[Audit:${payload.actionType}] ${payload.summary}`, {
        moduleName: `${payload.serviceCode}.${payload.entityType}`,
        errorCode: `AUDIT_${String(payload.actionType).toUpperCase()}`,
        extra: {
          entityType: payload.entityType,
          entityKey: payload.entityKey,
          importanceLevel: payload.importanceLevel,
          actorUserName: payload.actorUserName,
          requiresApproval: payload.requiresApproval,
        },
      });
    } catch {
      // ignore diagnostics bridge errors
    }
  }

  return requestAuditJson<AuditLogRecordResult>(cfg, 'recordImportantAction', {
    method: 'POST',
    body: payload,
  });
}

export async function fetchAuditLogsPaged(
  cfg: AuditClientConfig,
  query: AuditLogPagedQuery = {}
): Promise<AuditLogPagedResult> {
  return requestAuditJson<AuditLogPagedResult>(cfg, 'getPaged', {
    method: 'GET',
    query: {
      ServiceCode: query.serviceCode,
      ActionType: query.actionType,
      EntityType: query.entityType,
      ClientIp: query.clientIp,
      ActorUserName: query.actorUserName,
      ApprovalFilter: query.approvalFilter,
      Importance: query.importance,
      Search: query.search,
      FromUtc: query.fromUtc,
      ToUtc: query.toUtc,
      PageNumber: query.pageNumber ?? 1,
      PageSize: query.pageSize ?? 20,
    },
  });
}

export async function fetchAuditByIpSummary(
  cfg: AuditClientConfig,
  clientIp: string
): Promise<AuditLogIpSummaryResponse> {
  return requestAuditJson<AuditLogIpSummaryResponse>(cfg, 'getByIpSummary', {
    method: 'GET',
    query: { clientIp },
  });
}

export async function setAuditLogApproval(
  cfg: AuditClientConfig,
  request: AuditLogApprovalRequest
): Promise<AuditLogApprovalResult> {
  const actor = cfg.getActor?.();
  return requestAuditJson<AuditLogApprovalResult>(cfg, 'setApproval', {
    method: 'POST',
    body: {
      ...request,
      approvedBy: request.approvedBy ?? actor?.userName ?? undefined,
    },
  });
}

export function getApprovalStatusMeta(status: number): 'pending' | 'approved' | 'rejected' {
  if (status === AuditApprovalStatus.Approved) return 'approved';
  if (status === AuditApprovalStatus.Rejected) return 'rejected';
  return 'pending';
}

export class SayehBanAuditClient {
  private readonly config: AuditClientConfig;

  constructor(config: AuditClientConfig = {}) {
    this.config = config;
  }

  public recordImportantAction(input: ImportantActionInput): Promise<AuditLogRecordResult> {
    return recordImportantActionWithConfig(this.config, input);
  }

  public getPaged(query?: AuditLogPagedQuery): Promise<AuditLogPagedResult> {
    return fetchAuditLogsPaged(this.config, query);
  }

  public getByIpSummary(clientIp: string): Promise<AuditLogIpSummaryResponse> {
    return fetchAuditByIpSummary(this.config, clientIp);
  }

  public setApproval(request: AuditLogApprovalRequest): Promise<AuditLogApprovalResult> {
    return setAuditLogApproval(this.config, request);
  }
}

let globalAuditClient: SayehBanAuditClient | null = null;

export function initSayehBanAudit(config: AuditClientConfig): SayehBanAuditClient {
  globalAuditClient = new SayehBanAuditClient(config);
  return globalAuditClient;
}

export function getSayehBanAudit(): SayehBanAuditClient | null {
  return globalAuditClient;
}

export async function recordImportantAction(
  input: ImportantActionInput
): Promise<AuditLogRecordResult | null> {
  if (!globalAuditClient) return null;
  try {
    return await globalAuditClient.recordImportantAction(input);
  } catch {
    return null;
  }
}

const DEFAULT_HISTORY_ENDPOINTS: Required<EntityHistoryEndpointsConfig> = {
  record: 'api/EntityHistory/Record',
  getPaged: 'api/EntityHistory/GetPaged',
  getByIpSummary: 'api/EntityHistory/GetByIpSummary',
  setApproval: 'api/EntityHistory/SetApproval',
};

function buildEntityHistoryUrl(
  cfg: AuditClientConfig & { historyEndpoints?: EntityHistoryEndpointsConfig },
  key: keyof EntityHistoryEndpointsConfig,
  query?: Record<string, string | number | boolean | null | undefined>
): string {
  const base = resolveBaseUrl(cfg);
  const rel = (cfg.historyEndpoints?.[key] || DEFAULT_HISTORY_ENDPOINTS[key]).replace(/^\/+/, '');
  const full = base ? `${base}/${rel}` : `/${rel}`;
  if (!query) return full;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${full}?${qs}` : full;
}

async function requestEntityHistoryJson<T>(
  cfg: AuditClientConfig & { historyEndpoints?: EntityHistoryEndpointsConfig },
  key: keyof EntityHistoryEndpointsConfig,
  options?: {
    method?: 'GET' | 'POST';
    query?: Record<string, string | number | boolean | null | undefined>;
    body?: unknown;
  }
): Promise<T> {
  const fetchFn = cfg.fetcher || globalThis.fetch;
  if (!fetchFn) throw new Error('Fetch API is not available.');
  const url = buildEntityHistoryUrl(cfg, key, options?.query);
  const hasBody = options?.body !== undefined;
  const res = await fetchFn(url, {
    method: options?.method || 'GET',
    headers: buildHeaders(cfg, hasBody),
    body: hasBody ? JSON.stringify(options?.body) : undefined,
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
      (parsed && (parsed.message || parsed.Message || parsed.title)) ||
      (typeof parsed === 'string' && parsed) ||
      `HTTP ${res.status}`;
    const err = new Error(errMsg) as Error & { status?: number; data?: unknown };
    err.status = res.status;
    err.data = parsed;
    throw err;
  }
  return parsed as T;
}

export async function recordEntityHistory(
  cfg: AuditClientConfig & { historyEndpoints?: EntityHistoryEndpointsConfig },
  input: EntityHistoryRecordInput
): Promise<{ historyId: number; code: number; message: string }> {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : undefined;
  const { browser, os, deviceType } = detectBrowserSummary(ua);
  const actor = cfg.getActor?.();
  return requestEntityHistoryJson(cfg, 'record', {
    method: 'POST',
    body: {
      ...input,
      snapshotJson: input.snapshot !== undefined ? JSON.stringify(input.snapshot) : undefined,
      actorUserId: input.actorUserId ?? actor?.userId ?? undefined,
      actorUserName: input.actorUserName ?? actor?.userName ?? undefined,
      userAgent: ua,
      browser,
      os,
      deviceType,
    },
  });
}

export async function fetchEntityHistoryPaged(
  cfg: AuditClientConfig & { historyEndpoints?: EntityHistoryEndpointsConfig },
  query: EntityHistoryPagedQuery = {}
): Promise<EntityHistoryPagedResult> {
  return requestEntityHistoryJson<EntityHistoryPagedResult>(cfg, 'getPaged', {
    method: 'GET',
    query: {
      HistoryTable: query.historyTable,
      ActionType: query.actionType,
      ClientIp: query.clientIp,
      ActorUserName: query.actorUserName,
      ApprovalFilter: query.approvalFilter,
      Search: query.search,
      FromUtc: query.fromUtc,
      ToUtc: query.toUtc,
      PageNumber: query.pageNumber ?? 1,
      PageSize: query.pageSize ?? 20,
    },
  });
}

export async function fetchEntityHistoryByIpSummary(
  cfg: AuditClientConfig & { historyEndpoints?: EntityHistoryEndpointsConfig },
  clientIp: string
): Promise<EntityHistoryIpSummaryResponse> {
  return requestEntityHistoryJson<EntityHistoryIpSummaryResponse>(cfg, 'getByIpSummary', {
    method: 'GET',
    query: { clientIp },
  });
}

export async function setEntityHistoryApproval(
  cfg: AuditClientConfig & { historyEndpoints?: EntityHistoryEndpointsConfig },
  request: EntityHistoryApprovalRequest
): Promise<{ message: { code: number; message: string } }> {
  const actor = cfg.getActor?.();
  return requestEntityHistoryJson(cfg, 'setApproval', {
    method: 'POST',
    body: {
      ...request,
      approvedBy: request.approvedBy ?? actor?.userName ?? undefined,
    },
  });
}
