import { createStandardFrontendCodes } from './defaultCodes';
import {
  classifyDiagnosticOrigin,
  formatTitleWithOrigin,
  mergeOriginProperties,
  packageDiagnosticsBridge,
  SAYYEHBAN_REACT_PACKAGE_NAME,
} from './originClassifier';
import {
  DiagnosticCodeSeedItem,
  DiagnosticEventType,
  DiagnosticImportanceLevel,
  DiagnosticLogCaptureItem,
  DiagnosticLogLevel,
  DiagnosticsClientOptions,
  DiagnosticsReporter,
  SerilogIngestCaptureItem,
} from './types';

const LEVEL_RANK: Record<DiagnosticLogLevel, number> = {
  Verbose: 0,
  Debug: 1,
  Information: 2,
  Warning: 3,
  Error: 4,
  Fatal: 5,
};

const DEFAULT_EXCLUDED_PATHS = [
  '/api/DiagnosticLogs',
  '/api/SerilogLogs',
  '/api/DiagnosticCodes',
  '/hubs/diagnostics',
  '/favicon.ico',
];

function truncate(val: string | null | undefined, max: number): string | null {
  if (!val) return null;
  return val.length > max ? val.slice(0, max - 3) + '...' : val;
}

function getSafeWindowLocation(): { path: string; href: string } {
  if (typeof window === 'undefined' || !window.location) {
    return { path: '/', href: '' };
  }
  return {
    path: window.location.pathname || '/',
    href: window.location.href || '',
  };
}

function createCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export class SayehBanDiagnosticsClient implements DiagnosticsReporter {
  private readonly options: Required<
    Pick<
      DiagnosticsClientOptions,
      | 'enabled'
      | 'useSignalR'
      | 'fallbackToHttpWhenSignalRDisconnected'
      | 'serviceName'
      | 'applicationName'
      | 'platformName'
      | 'technologyName'
      | 'programmingLanguageName'
      | 'appVersion'
      | 'environmentName'
      | 'defaultLanguageCode'
      | 'errorCodePrefix'
      | 'minimumLevel'
      | 'forwardLogsToDiagnosticLogs'
      | 'captureGlobalErrors'
      | 'captureUnhandledRejections'
      | 'captureConsoleErrorsAndWarnings'
      | 'captureHttpStatusErrorsAndWarnings'
      | 'captureSlowRequests'
      | 'slowRequestThresholdMs'
      | 'autoSeedDiagnosticCodes'
      | 'batchSize'
      | 'flushIntervalMs'
      | 'maxQueueCapacity'
    >
  > & {
    gatewayBaseUrl: string | (() => string);
    diagnosticsRoutePrefix: string | (() => string);
    signalR?: any;
    getAccessToken?: () => string | null | undefined;
    excludedPaths: string[];
    startupCodes: DiagnosticCodeSeedItem[];
  };

  private diagQueue: DiagnosticLogCaptureItem[] = [];
  private serilogQueue: SerilogIngestCaptureItem[] = [];
  private flushTimer: ReturnType<typeof setInterval> | null = null;
  private hubConnection: any = null;
  private hubConnecting = false;
  private nextReconnectAt = 0;
  private hasSeededCodes = false;
  private isDisposed = false;
  private isHandlingConsole = false;

  private origConsoleError: ((...args: any[]) => void) | null = null;
  private origConsoleWarn: ((...args: any[]) => void) | null = null;
  private errorListener: ((ev: ErrorEvent) => void) | null = null;
  private rejectionListener: ((ev: PromiseRejectionEvent) => void) | null = null;
  private pageHideListener: (() => void) | null = null;

  constructor(config: DiagnosticsClientOptions) {
    const svc = (config.serviceName || 'SayehBanReactApp').trim();
    const prefix = (
      config.errorCodePrefix ||
      svc.replace(/^API_/i, '').replace(/[^a-zA-Z0-9_]/g, '_')
    )
      .trim()
      .toUpperCase();

    const defaultEnv =
      typeof window !== 'undefined' &&
      (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1')
        ? 'Development'
        : 'Production';

    this.options = {
      enabled: config.enabled ?? true,
      gatewayBaseUrl: config.gatewayBaseUrl ?? 'http://localhost:8095',
      diagnosticsRoutePrefix: config.diagnosticsRoutePrefix ?? 'diagnostics',
      useSignalR: config.useSignalR ?? true,
      signalR: config.signalR,
      getAccessToken: config.getAccessToken,
      fallbackToHttpWhenSignalRDisconnected: config.fallbackToHttpWhenSignalRDisconnected ?? true,
      serviceName: svc,
      applicationName: (config.applicationName || svc).trim(),
      platformName: config.platformName || 'Web',
      technologyName: config.technologyName || 'React',
      programmingLanguageName: config.programmingLanguageName || 'JavaScript',
      appVersion: config.appVersion || '1.0.0',
      environmentName: config.environmentName || defaultEnv,
      defaultLanguageCode: (config.defaultLanguageCode || 'fa').trim().toLowerCase(),
      errorCodePrefix: prefix,
      minimumLevel: config.minimumLevel || 'Warning',
      forwardLogsToDiagnosticLogs: config.forwardLogsToDiagnosticLogs ?? true,
      captureGlobalErrors: config.captureGlobalErrors ?? true,
      captureUnhandledRejections: config.captureUnhandledRejections ?? true,
      captureConsoleErrorsAndWarnings: config.captureConsoleErrorsAndWarnings ?? true,
      captureHttpStatusErrorsAndWarnings: config.captureHttpStatusErrorsAndWarnings ?? true,
      captureSlowRequests: config.captureSlowRequests ?? true,
      slowRequestThresholdMs: config.slowRequestThresholdMs ?? 1500,
      autoSeedDiagnosticCodes: config.autoSeedDiagnosticCodes ?? true,
      batchSize: Math.max(1, Math.min(250, config.batchSize ?? 25)),
      flushIntervalMs: Math.max(500, Math.min(30000, config.flushIntervalMs ?? 2000)),
      maxQueueCapacity: Math.max(50, Math.min(10000, config.maxQueueCapacity ?? 2000)),
      excludedPaths: Array.from(
        new Set([...DEFAULT_EXCLUDED_PATHS, ...(config.excludedPaths || [])])
      ),
      startupCodes:
        config.startupCodes && config.startupCodes.length > 0
          ? config.startupCodes
          : createStandardFrontendCodes(svc, prefix, config.defaultLanguageCode || 'fa'),
    };
  }

  public start(): void {
    if (!this.options.enabled || this.isDisposed) return;

    packageDiagnosticsBridge.registerReporter(this, this.options);
    this.installGlobalHandlers();

    if (typeof window !== 'undefined' && !this.flushTimer) {
      this.flushTimer = setInterval(() => {
        void this.flush();
      }, this.options.flushIntervalMs);
    }

    if (typeof window !== 'undefined') {
      void this.ensureConnectedAndSeed();
    }
  }

  public dispose(): void {
    this.isDisposed = true;
    packageDiagnosticsBridge.unregisterReporter(this);
    this.uninstallGlobalHandlers();

    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    void this.flush({ useKeepalive: true });
    if (this.hubConnection) {
      try {
        void this.hubConnection.stop();
      } catch {
        // ignore
      }
      this.hubConnection = null;
    }
  }

  public isExcludedPath(urlOrPath: string | null | undefined): boolean {
    if (!urlOrPath) return false;
    const lower = urlOrPath.toLowerCase();
    return this.options.excludedPaths.some((p) => lower.includes(p.toLowerCase()));
  }

  public captureDiagnosticLog(
    item: Partial<DiagnosticLogCaptureItem> & { message: string }
  ): void {
    if (!this.options.enabled || this.isDisposed || !item?.message) return;

    const { path } = getSafeWindowLocation();
    const importanceLevel = item.importanceLevel ?? DiagnosticImportanceLevel.Medium;

    const enriched: DiagnosticLogCaptureItem = {
      actionFlag: item.actionFlag || 'UPSERT',
      errorCode: item.errorCode || `${this.options.errorCodePrefix}_EVENT`,
      serviceName: item.serviceName || this.options.serviceName,
      eventType: item.eventType ?? DiagnosticEventType.Error,
      importanceLevel,
      isDeletable:
        item.isDeletable ?? importanceLevel <= DiagnosticImportanceLevel.Medium,
      languageCode: item.languageCode || this.options.defaultLanguageCode,
      title: truncate(item.title || item.message, 250) || undefined,
      message: truncate(item.message, 2000) || '',
      resolutionHint: truncate(item.resolutionHint, 4000),
      stackTrace: truncate(item.stackTrace, 4000),
      requestPath: truncate(item.requestPath ?? path, 500),
      httpMethod: item.httpMethod || null,
      httpStatusCode: item.httpStatusCode ?? null,
      correlationId: item.correlationId || createCorrelationId(),
      clientIp: item.clientIp || null,
      environmentName: item.environmentName || this.options.environmentName,
      logLevel: item.logLevel || 'Error',
      sourceContext: truncate(item.sourceContext, 300),
      messageTemplate: truncate(item.messageTemplate, 1000),
      machineName:
        item.machineName ||
        (typeof navigator !== 'undefined' ? navigator.platform || 'Browser' : 'Node'),
      propertiesJson: truncate(item.propertiesJson, 4000),
      platformName: item.platformName || this.options.platformName,
      technologyName: item.technologyName || this.options.technologyName,
      programmingLanguageName:
        item.programmingLanguageName || this.options.programmingLanguageName,
      applicationName: item.applicationName || this.options.applicationName,
      moduleName: truncate(item.moduleName, 150),
      appVersion: item.appVersion || this.options.appVersion,
      occurredAt: item.occurredAt || new Date().toISOString(),
    };

    if (this.diagQueue.length >= this.options.maxQueueCapacity) {
      this.diagQueue.shift();
    }
    this.diagQueue.push(enriched);
  }

  public captureSerilogEvent(
    item: Partial<SerilogIngestCaptureItem> & { message: string }
  ): void {
    if (!this.options.enabled || this.isDisposed || !item?.message) return;

    const level = (item.level || 'Warning') as DiagnosticLogLevel;
    const minRank = LEVEL_RANK[this.options.minimumLevel] ?? LEVEL_RANK.Warning;
    const itemRank = LEVEL_RANK[level] ?? LEVEL_RANK.Warning;
    if (itemRank < minRank) return;

    const { path } = getSafeWindowLocation();
    const enriched: SerilogIngestCaptureItem = {
      level,
      serviceName: item.serviceName || this.options.serviceName,
      errorCode: item.errorCode || `${this.options.errorCodePrefix}_LOG_${level.toUpperCase()}`,
      messageTemplate: truncate(item.messageTemplate || item.message, 1000),
      message: truncate(item.message, 4000) || '',
      exception: truncate(item.exception, 4000),
      sourceContext: truncate(item.sourceContext, 300),
      requestPath: truncate(item.requestPath ?? path, 500),
      httpMethod: item.httpMethod || null,
      httpStatusCode: item.httpStatusCode ?? null,
      correlationId: item.correlationId || createCorrelationId(),
      clientIp: item.clientIp || null,
      environmentName: item.environmentName || this.options.environmentName,
      machineName:
        item.machineName ||
        (typeof navigator !== 'undefined' ? navigator.platform || 'Browser' : 'Node'),
      propertiesJson: truncate(item.propertiesJson, 4000),
      occurredAt: item.occurredAt || new Date().toISOString(),
      platformName: item.platformName || this.options.platformName,
      technologyName: item.technologyName || this.options.technologyName,
      programmingLanguageName:
        item.programmingLanguageName || this.options.programmingLanguageName,
      applicationName: item.applicationName || this.options.applicationName,
      moduleName: truncate(item.moduleName, 150),
      appVersion: item.appVersion || this.options.appVersion,
    };

    if (this.serilogQueue.length >= this.options.maxQueueCapacity) {
      this.serilogQueue.shift();
    }
    this.serilogQueue.push(enriched);
  }

  public captureException(
    error: unknown,
    opts?: {
      moduleName?: string;
      message?: string;
      isFatal?: boolean;
      errorCode?: string;
      resolutionHint?: string;
      extra?: Record<string, unknown>;
    }
  ): void {
    const errObj = error instanceof Error ? error : new Error(String(error ?? 'Unknown error'));
    const origin = classifyDiagnosticOrigin({
      error: errObj,
      sourceContext: opts?.moduleName,
      moduleName: opts?.moduleName,
    });

    const errorCode =
      opts?.errorCode ||
      (origin.isPackageOrigin
        ? 'SBREACT_PKG_ERROR'
        : `${this.options.errorCodePrefix}_UNHANDLED_ERROR`);
    const level: DiagnosticLogLevel = opts?.isFatal ? 'Fatal' : 'Error';
    const message = opts?.message || errObj.message || 'Unhandled client error';
    const moduleLabel = origin.isPackageOrigin
      ? origin.detectedModuleName || SAYYEHBAN_REACT_PACKAGE_NAME
      : opts?.moduleName || 'ClientRuntime';

    const propertiesJson = mergeOriginProperties(
      {
        url: getSafeWindowLocation().href,
        errorName: errObj.name,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      },
      origin,
      opts?.extra
    );

    const title = formatTitleWithOrigin(
      `خطا در ${moduleLabel} (${this.options.serviceName})`,
      origin
    );

    this.captureDiagnosticLog({
      errorCode,
      eventType: DiagnosticEventType.Error,
      importanceLevel: opts?.isFatal
        ? DiagnosticImportanceLevel.Critical
        : DiagnosticImportanceLevel.High,
      isDeletable: false,
      title,
      message,
      resolutionHint:
        opts?.resolutionHint ||
        (origin.isPackageOrigin
          ? `خطا از درون پکیج ${origin.packageName} رخ داده است؛ ورودی‌های ارسال‌شده و StackTrace را بررسی کنید.`
          : 'جزئیات StackTrace، مسیر صفحه و کد خطا را در پنل Diagnostics بررسی کنید.'),
      stackTrace: errObj.stack || String(errObj),
      logLevel: level,
      sourceContext: origin.isPackageOrigin
        ? origin.packageName || SAYYEHBAN_REACT_PACKAGE_NAME
        : opts?.moduleName || this.options.serviceName,
      moduleName: moduleLabel,
      propertiesJson,
    });

    this.captureSerilogEvent({
      level,
      errorCode,
      messageTemplate: '[{ErrorOrigin}] {Module}: {Message}',
      message: `${title} - ${message}`,
      exception: errObj.stack || String(errObj),
      sourceContext: origin.isPackageOrigin
        ? origin.packageName || SAYYEHBAN_REACT_PACKAGE_NAME
        : opts?.moduleName || this.options.serviceName,
      moduleName: moduleLabel,
      propertiesJson,
    });
  }

  public captureWarning(
    message: string,
    opts?: {
      moduleName?: string;
      errorCode?: string;
      error?: unknown;
      resolutionHint?: string;
      extra?: Record<string, unknown>;
    }
  ): void {
    const origin = classifyDiagnosticOrigin({
      error: opts?.error,
      sourceContext: opts?.moduleName,
      moduleName: opts?.moduleName,
    });

    const errorCode =
      opts?.errorCode ||
      (origin.isPackageOrigin
        ? 'SBREACT_PKG_WARNING'
        : `${this.options.errorCodePrefix}_WARNING`);
    const moduleLabel = origin.isPackageOrigin
      ? origin.detectedModuleName || SAYYEHBAN_REACT_PACKAGE_NAME
      : opts?.moduleName || 'ClientRuntime';
    const title = formatTitleWithOrigin(`هشدار در ${moduleLabel}`, origin);
    const propertiesJson = mergeOriginProperties(
      { url: getSafeWindowLocation().href },
      origin,
      opts?.extra
    );

    this.captureDiagnosticLog({
      errorCode,
      eventType: DiagnosticEventType.Warning,
      importanceLevel: DiagnosticImportanceLevel.Medium,
      isDeletable: true,
      title,
      message,
      resolutionHint: opts?.resolutionHint,
      stackTrace: opts?.error instanceof Error ? opts.error.stack : null,
      logLevel: 'Warning',
      sourceContext: origin.isPackageOrigin
        ? origin.packageName || SAYYEHBAN_REACT_PACKAGE_NAME
        : opts?.moduleName || this.options.serviceName,
      moduleName: moduleLabel,
      propertiesJson,
    });

    this.captureSerilogEvent({
      level: 'Warning',
      errorCode,
      messageTemplate: '{Module}: {Message}',
      message: `${title} - ${message}`,
      exception: opts?.error instanceof Error ? opts.error.stack : null,
      sourceContext: moduleLabel,
      moduleName: moduleLabel,
      propertiesJson,
    });
  }

  public captureError(
    message: string,
    opts?: {
      moduleName?: string;
      errorCode?: string;
      error?: unknown;
      resolutionHint?: string;
      extra?: Record<string, unknown>;
    }
  ): void {
    if (opts?.error instanceof Error) {
      this.captureException(opts.error, {
        moduleName: opts.moduleName,
        message,
        errorCode: opts.errorCode,
        resolutionHint: opts.resolutionHint,
        extra: opts.extra,
      });
      return;
    }

    const origin = classifyDiagnosticOrigin({
      error: opts?.error,
      sourceContext: opts?.moduleName,
      moduleName: opts?.moduleName,
    });
    const errorCode =
      opts?.errorCode ||
      (origin.isPackageOrigin
        ? 'SBREACT_PKG_ERROR'
        : `${this.options.errorCodePrefix}_ERROR`);
    const moduleLabel = origin.isPackageOrigin
      ? origin.detectedModuleName || SAYYEHBAN_REACT_PACKAGE_NAME
      : opts?.moduleName || 'ClientRuntime';
    const title = formatTitleWithOrigin(`خطا در ${moduleLabel}`, origin);
    const propertiesJson = mergeOriginProperties(
      { url: getSafeWindowLocation().href },
      origin,
      opts?.extra
    );

    this.captureDiagnosticLog({
      errorCode,
      eventType: DiagnosticEventType.Error,
      importanceLevel: DiagnosticImportanceLevel.High,
      isDeletable: false,
      title,
      message,
      resolutionHint: opts?.resolutionHint,
      logLevel: 'Error',
      sourceContext: moduleLabel,
      moduleName: moduleLabel,
      propertiesJson,
    });

    this.captureSerilogEvent({
      level: 'Error',
      errorCode,
      messageTemplate: '{Module}: {Message}',
      message: `${title} - ${message}`,
      sourceContext: moduleLabel,
      moduleName: moduleLabel,
      propertiesJson,
    });
  }

  public captureInfo(
    message: string,
    opts?: {
      moduleName?: string;
      errorCode?: string;
      extra?: Record<string, unknown>;
    }
  ): void {
    const moduleLabel = opts?.moduleName || this.options.serviceName;
    this.captureSerilogEvent({
      level: 'Information',
      errorCode: opts?.errorCode || `${this.options.errorCodePrefix}_INFO`,
      message,
      sourceContext: moduleLabel,
      moduleName: moduleLabel,
      propertiesJson: JSON.stringify({
        ErrorOrigin: 'HostProject',
        ...(opts?.extra || {}),
      }),
    });
  }

  public captureHttpSignal(params: {
    url: string;
    method?: string;
    statusCode?: number | null;
    elapsedMs: number;
    correlationId?: string | null;
    errorMessage?: string | null;
    isNetworkError?: boolean;
  }): void {
    if (!this.options.enabled || this.isDisposed) return;
    if (this.isExcludedPath(params.url)) return;

    const method = (params.method || 'GET').toUpperCase();
    const status = params.statusCode ?? null;
    const elapsedMs = Math.round(params.elapsedMs || 0);
    const correlationId = params.correlationId || createCorrelationId();

    if (params.isNetworkError) {
      this.captureDiagnosticLog({
        errorCode: `${this.options.errorCodePrefix}_NETWORK_ERROR`,
        eventType: DiagnosticEventType.Error,
        importanceLevel: DiagnosticImportanceLevel.High,
        isDeletable: false,
        title: `خطای ارتباط شبکه در ${method} ${params.url}`,
        message:
          params.errorMessage ||
          `ارتباط با ${params.url} در ${elapsedMs} میلی‌ثانیه با خطای شبکه متوقف شد.`,
        resolutionHint: 'وضعیت Gateway، دسترسی شبکه و تنظیمات CORS را بررسی کنید.',
        requestPath: params.url,
        httpMethod: method,
        httpStatusCode: status ?? 0,
        correlationId,
        logLevel: 'Error',
        moduleName: 'HttpClient',
        sourceContext: 'SayehBan.HttpClient',
        propertiesJson: JSON.stringify({
          ErrorOrigin: 'HostProject',
          ElapsedMs: elapsedMs,
          Url: params.url,
        }),
      });
      return;
    }

    if (this.options.captureHttpStatusErrorsAndWarnings && status !== null && status >= 400) {
      const isServerError = status >= 500;
      const importance = isServerError
        ? DiagnosticImportanceLevel.High
        : status === 401 || status === 403 || status === 429
          ? DiagnosticImportanceLevel.Medium
          : DiagnosticImportanceLevel.Low;

      this.captureDiagnosticLog({
        errorCode: `${this.options.errorCodePrefix}_HTTP_${status}`,
        eventType: isServerError ? DiagnosticEventType.Error : DiagnosticEventType.Warning,
        importanceLevel: importance,
        isDeletable: !isServerError,
        title: isServerError
          ? `خطای سرور (HTTP ${status}) در ${params.url}`
          : `هشدار پاسخ HTTP ${status} در ${params.url}`,
        message:
          params.errorMessage ||
          `درخواست ${method} به ${params.url} با کد وضعیت ${status} در ${elapsedMs}ms پاسخ دریافت کرد.`,
        requestPath: params.url,
        httpMethod: method,
        httpStatusCode: status,
        correlationId,
        logLevel: isServerError ? 'Error' : 'Warning',
        moduleName: 'HttpClient',
        sourceContext: 'SayehBan.HttpClient',
        propertiesJson: JSON.stringify({
          ErrorOrigin: 'HostProject',
          ElapsedMs: elapsedMs,
          Url: params.url,
        }),
      });
    }

    if (
      this.options.captureSlowRequests &&
      elapsedMs >= this.options.slowRequestThresholdMs &&
      (status === null || status < 500)
    ) {
      this.captureDiagnosticLog({
        errorCode: `${this.options.errorCodePrefix}_SLOW_REQUEST`,
        eventType: DiagnosticEventType.Warning,
        importanceLevel: DiagnosticImportanceLevel.Medium,
        isDeletable: true,
        title: `هشدار کندی پاسخ (${elapsedMs}ms) در ${params.url}`,
        message: `درخواست ${method} ${params.url} بیشتر از آستانه ${this.options.slowRequestThresholdMs}ms زمان برد (${elapsedMs}ms).`,
        requestPath: params.url,
        httpMethod: method,
        httpStatusCode: status,
        correlationId,
        logLevel: 'Warning',
        moduleName: 'HttpClient',
        sourceContext: 'SayehBan.HttpClient',
        propertiesJson: JSON.stringify({
          ErrorOrigin: 'HostProject',
          ElapsedMs: elapsedMs,
          ThresholdMs: this.options.slowRequestThresholdMs,
          Url: params.url,
        }),
      });
    }
  }

  public readonly log = {
    info: (message: string, extra?: Record<string, unknown>, moduleName?: string) =>
      this.captureInfo(message, { extra, moduleName }),
    warn: (message: string, extra?: Record<string, unknown>, moduleName?: string) =>
      this.captureWarning(message, { extra, moduleName }),
    error: (message: string, error?: unknown, extra?: Record<string, unknown>, moduleName?: string) =>
      this.captureError(message, { error, extra, moduleName }),
    fatal: (message: string, error?: unknown, extra?: Record<string, unknown>, moduleName?: string) =>
      this.captureException(error || new Error(message), {
        message,
        isFatal: true,
        extra,
        moduleName,
      }),
  };

  public async seedDiagnosticCodes(codes: DiagnosticCodeSeedItem[]): Promise<void> {
    if (!this.options.enabled || !codes || codes.length === 0) return;
    const prepared = codes
      .filter((c) => Boolean(c.errorCode?.trim()))
      .map((c) => ({
        ...c,
        actionFlag: c.actionFlag || 'UPSERT',
        serviceName: c.serviceName || this.options.serviceName,
        languageCode: c.languageCode || this.options.defaultLanguageCode,
      }));

    if (prepared.length === 0) return;

    if (await this.tryInvokeHub('SeedDiagnosticCodes', [prepared])) {
      return;
    }

    if (!this.options.fallbackToHttpWhenSignalRDisconnected) return;
    await this.postHttpJson('api/DiagnosticCodes/BulkMerge', prepared);
  }

  public async flush(opts?: { useKeepalive?: boolean }): Promise<void> {
    if (!this.options.enabled) return;

    if (this.options.useSignalR && Date.now() >= this.nextReconnectAt) {
      await this.ensureConnectedAndSeed();
    }

    const diagBatch = this.diagQueue.splice(0, this.options.batchSize);
    const serilogBatch = this.serilogQueue.splice(0, this.options.batchSize);

    if (diagBatch.length > 0) {
      const sentViaHub = !opts?.useKeepalive && (await this.tryInvokeHub('ReportDiagnosticLogsBulk', [diagBatch]));
      if (!sentViaHub && this.options.fallbackToHttpWhenSignalRDisconnected) {
        await this.postHttpJson(
          'api/DiagnosticLogs/BulkMerge?returnAffectedRows=false',
          diagBatch,
          opts?.useKeepalive
        );
      }
    }

    if (serilogBatch.length > 0) {
      const sentViaHub =
        !opts?.useKeepalive &&
        (await this.tryInvokeHub('IngestSerilogBulk', [
          serilogBatch,
          this.options.forwardLogsToDiagnosticLogs,
        ]));
      if (!sentViaHub && this.options.fallbackToHttpWhenSignalRDisconnected) {
        const forward = this.options.forwardLogsToDiagnosticLogs ? 'true' : 'false';
        await this.postHttpJson(
          `api/SerilogLogs/IngestBulk?forwardToDiagnosticLogs=${forward}&returnResolvedContext=false`,
          serilogBatch,
          opts?.useKeepalive
        );
      }
    }
  }

  private resolveBaseUrl(): string {
    const raw =
      typeof this.options.gatewayBaseUrl === 'function'
        ? this.options.gatewayBaseUrl()
        : this.options.gatewayBaseUrl;
    return String(raw || 'http://localhost:8095').trim().replace(/\/+$/, '');
  }

  private resolvePrefix(): string {
    const raw =
      typeof this.options.diagnosticsRoutePrefix === 'function'
        ? this.options.diagnosticsRoutePrefix()
        : this.options.diagnosticsRoutePrefix;
    return String(raw || '')
      .trim()
      .replace(/^\/+|\/+$/g, '');
  }

  private buildGatewayUrl(relativePath: string): string {
    const base = this.resolveBaseUrl();
    const prefix = this.resolvePrefix();
    const cleanRel = relativePath.replace(/^\/+/, '');
    return prefix ? `${base}/${prefix}/${cleanRel}` : `${base}/${cleanRel}`;
  }

  private async ensureConnectedAndSeed(): Promise<void> {
    if (this.isDisposed) return;

    if (this.options.useSignalR && this.options.signalR?.HubConnectionBuilder) {
      const state = this.hubConnection?.state;
      const connectedStates = ['Connected', 'Connecting', 'Reconnecting', 1, 2, 4];
      if (!this.hubConnecting && (!this.hubConnection || !connectedStates.includes(state))) {
        this.hubConnecting = true;
        try {
          const hubUrl = this.buildGatewayUrl('hubs/diagnostics');
          const token = this.options.getAccessToken?.();
          const builder = new this.options.signalR.HubConnectionBuilder()
            .withUrl(hubUrl, token ? { accessTokenFactory: () => token } : {})
            .withAutomaticReconnect([0, 2000, 5000, 15000]);

          if (this.options.signalR.LogLevel?.None !== undefined) {
            builder.configureLogging(this.options.signalR.LogLevel.None);
          }

          this.hubConnection = builder.build();
          this.hubConnection.onreconnected(async () => {
            try {
              await this.hubConnection?.invoke('JoinGroup', `app:${this.options.applicationName}`);
              await this.hubConnection?.invoke('JoinGroup', `service:${this.options.serviceName}`);
            } catch {
              // ignore group join retry errors
            }
          });

          await this.hubConnection.start();
          await this.hubConnection.invoke('JoinGroup', `app:${this.options.applicationName}`);
          await this.hubConnection.invoke('JoinGroup', `service:${this.options.serviceName}`);
        } catch {
          this.nextReconnectAt = Date.now() + 10000;
        } finally {
          this.hubConnecting = false;
        }
      }
    }

    if (!this.hasSeededCodes && this.options.autoSeedDiagnosticCodes && this.options.startupCodes.length > 0) {
      this.hasSeededCodes = true;
      await this.seedDiagnosticCodes(this.options.startupCodes);
    }
  }

  private async tryInvokeHub(methodName: string, args: unknown[]): Promise<boolean> {
    if (!this.options.useSignalR || !this.hubConnection) return false;
    const state = this.hubConnection.state;
    if (state !== 'Connected' && state !== 1) return false;

    try {
      await this.hubConnection.invoke(methodName, ...args);
      return true;
    } catch {
      return false;
    }
  }

  private async postHttpJson(
    relativePath: string,
    payload: unknown,
    useKeepalive = false
  ): Promise<void> {
    if (typeof fetch !== 'function') return;
    try {
      const url = this.buildGatewayUrl(relativePath);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      const token = this.options.getAccessToken?.();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        keepalive: useKeepalive,
      });
    } catch {
      // Never throw from diagnostics transport
    }
  }

  private installGlobalHandlers(): void {
    if (typeof window === 'undefined') return;

    if (this.options.captureGlobalErrors && !this.errorListener) {
      this.errorListener = (event: ErrorEvent) => {
        if (event.message && this.isExcludedPath(event.filename)) return;
        this.captureException(event.error || new Error(event.message || 'Window Error'), {
          moduleName: event.filename ? `${event.filename}:${event.lineno}` : 'Window.Error',
          message: event.message,
          isFatal: true,
          errorCode: `${this.options.errorCodePrefix}_UNHANDLED_ERROR`,
          extra: {
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
          },
        });
      };
      window.addEventListener('error', this.errorListener);
    }

    if (this.options.captureUnhandledRejections && !this.rejectionListener) {
      this.rejectionListener = (event: PromiseRejectionEvent) => {
        this.captureException(event.reason || new Error('Unhandled Promise Rejection'), {
          moduleName: 'Promise.UnhandledRejection',
          isFatal: false,
          errorCode: `${this.options.errorCodePrefix}_UNHANDLED_REJECTION`,
        });
      };
      window.addEventListener('unhandledrejection', this.rejectionListener);
    }

    if (!this.pageHideListener) {
      this.pageHideListener = () => {
        void this.flush({ useKeepalive: true });
      };
      window.addEventListener('pagehide', this.pageHideListener);
    }

    if (this.options.captureConsoleErrorsAndWarnings && !this.origConsoleError) {
      this.origConsoleError = console.error.bind(console);
      this.origConsoleWarn = console.warn.bind(console);

      console.error = (...args: any[]) => {
        this.origConsoleError?.(...args);
        this.handleConsoleCall('Error', args);
      };

      console.warn = (...args: any[]) => {
        this.origConsoleWarn?.(...args);
        this.handleConsoleCall('Warning', args);
      };
    }
  }

  private uninstallGlobalHandlers(): void {
    if (typeof window === 'undefined') return;

    if (this.errorListener) {
      window.removeEventListener('error', this.errorListener);
      this.errorListener = null;
    }
    if (this.rejectionListener) {
      window.removeEventListener('unhandledrejection', this.rejectionListener);
      this.rejectionListener = null;
    }
    if (this.pageHideListener) {
      window.removeEventListener('pagehide', this.pageHideListener);
      this.pageHideListener = null;
    }
    if (this.origConsoleError) {
      console.error = this.origConsoleError;
      this.origConsoleError = null;
    }
    if (this.origConsoleWarn) {
      console.warn = this.origConsoleWarn;
      this.origConsoleWarn = null;
    }
  }

  private handleConsoleCall(level: 'Error' | 'Warning', args: any[]): void {
    if (this.isHandlingConsole || this.isDisposed) return;
    this.isHandlingConsole = true;

    try {
      const text = args
        .map((a) => {
          if (a instanceof Error) return a.message;
          if (typeof a === 'string') return a;
          try {
            return JSON.stringify(a);
          } catch {
            return String(a);
          }
        })
        .join(' ')
        .trim();

      if (
        !text ||
        text.includes('[DiagnosticsClient]') ||
        text.includes('SkipDiagnosticsSink') ||
        this.isExcludedPath(text)
      ) {
        return;
      }

      const firstError = args.find((a) => a instanceof Error);
      if (level === 'Error') {
        this.captureError(text, {
          moduleName: 'Console.Error',
          error: firstError,
        });
      } else {
        this.captureWarning(text, {
          moduleName: 'Console.Warn',
          error: firstError,
        });
      }
    } finally {
      this.isHandlingConsole = false;
    }
  }
}

let globalClient: SayehBanDiagnosticsClient | null = null;

export function initSayehBanDiagnostics(
  config: DiagnosticsClientOptions
): SayehBanDiagnosticsClient {
  if (globalClient) {
    globalClient.dispose();
  }
  globalClient = new SayehBanDiagnosticsClient(config);
  globalClient.start();
  return globalClient;
}

export function getSayehBanDiagnostics(): SayehBanDiagnosticsClient | null {
  return globalClient;
}

export function shutdownSayehBanDiagnostics(): void {
  if (globalClient) {
    globalClient.dispose();
    globalClient = null;
  }
}
