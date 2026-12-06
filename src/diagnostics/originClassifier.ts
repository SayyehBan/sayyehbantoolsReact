import {
  DiagnosticEventType,
  DiagnosticImportanceLevel,
  DiagnosticOriginInfo,
  DiagnosticsClientOptions,
  DiagnosticsReporter,
} from './types';

export const SAYYEHBAN_REACT_PACKAGE_NAME = '@sayyehban/sayyehbantools';
export const SAYYEHBAN_REACT_PACKAGE_VERSION = '6.1.7';

function looksLikePackageFrame(value: string): boolean {
  const lower = value.toLowerCase();
  if (lower.includes('diagnosticsclient') || lower.includes('originclassifier')) {
    return false;
  }
  return (
    lower.includes('@sayyehban/sayyehbantools') ||
    lower.includes('sayyehbantools/dist') ||
    lower.includes('sayyehbantools/src') ||
    lower.includes('sayyehbantoolsreact')
  );
}

export function classifyDiagnosticOrigin(params: {
  error?: unknown;
  sourceContext?: string | null;
  moduleName?: string | null;
  explicitOrigin?: string | null;
  explicitPackageName?: string | null;
}): DiagnosticOriginInfo {
  const { error, sourceContext, moduleName, explicitOrigin, explicitPackageName } = params;

  if (
    String(explicitOrigin || '').toLowerCase() === 'package' ||
    (explicitPackageName && String(explicitPackageName).trim().length > 0)
  ) {
    return {
      errorOrigin: 'Package',
      packageName: explicitPackageName?.trim() || SAYYEHBAN_REACT_PACKAGE_NAME,
      detectedModuleName: moduleName || sourceContext || undefined,
      isPackageOrigin: true,
    };
  }

  const stack =
    error && typeof error === 'object' && 'stack' in error
      ? String((error as { stack?: unknown }).stack || '')
      : '';

  if (stack) {
    const lines = stack.split(/\r?\n/);
    for (const line of lines) {
      if (looksLikePackageFrame(line)) {
        return {
          errorOrigin: 'Package',
          packageName: SAYYEHBAN_REACT_PACKAGE_NAME,
          detectedModuleName: moduleName || sourceContext || SAYYEHBAN_REACT_PACKAGE_NAME,
          isPackageOrigin: true,
        };
      }
    }
  }

  if (sourceContext && looksLikePackageFrame(sourceContext)) {
    return {
      errorOrigin: 'Package',
      packageName: SAYYEHBAN_REACT_PACKAGE_NAME,
      detectedModuleName: moduleName || sourceContext,
      isPackageOrigin: true,
    };
  }

  if (moduleName && looksLikePackageFrame(moduleName)) {
    return {
      errorOrigin: 'Package',
      packageName: SAYYEHBAN_REACT_PACKAGE_NAME,
      detectedModuleName: moduleName,
      isPackageOrigin: true,
    };
  }

  return {
    errorOrigin: 'HostProject',
    detectedModuleName: moduleName || sourceContext || undefined,
    isPackageOrigin: false,
  };
}

export function formatTitleWithOrigin(baseTitle: string, origin: DiagnosticOriginInfo): string {
  if (!origin.isPackageOrigin || !origin.packageName) return baseTitle;
  const prefix = `[Package: ${origin.packageName}]`;
  return baseTitle.startsWith(prefix) ? baseTitle : `${prefix} ${baseTitle}`;
}

export function mergeOriginProperties(
  existing: Record<string, unknown> | string | null | undefined,
  origin: DiagnosticOriginInfo,
  extra?: Record<string, unknown>
): string {
  let obj: Record<string, unknown> = {};
  if (typeof existing === 'string' && existing.trim()) {
    try {
      const parsed = JSON.parse(existing);
      if (parsed && typeof parsed === 'object') {
        obj = { ...(parsed as Record<string, unknown>) };
      }
    } catch {
      obj.rawProperties = existing;
    }
  } else if (existing && typeof existing === 'object') {
    obj = { ...existing };
  }

  if (extra) {
    Object.assign(obj, extra);
  }

  obj.ErrorOrigin = origin.errorOrigin;
  if (origin.packageName) {
    obj.PackageName = origin.packageName;
    obj.PackageVersion = SAYYEHBAN_REACT_PACKAGE_VERSION;
  }
  if (origin.detectedModuleName && !obj.DetectedModule) {
    obj.DetectedModule = origin.detectedModuleName;
  }

  return JSON.stringify(obj);
}

class PackageDiagnosticsBridge {
  private reporter: DiagnosticsReporter | null = null;
  private options: DiagnosticsClientOptions | null = null;
  private isReporting = false;

  registerReporter(reporter: DiagnosticsReporter, options?: DiagnosticsClientOptions): void {
    this.reporter = reporter;
    this.options = options || null;
  }

  unregisterReporter(reporter: DiagnosticsReporter): void {
    if (this.reporter === reporter) {
      this.reporter = null;
    }
  }

  reportWarning(
    module: string,
    errorCodeSuffix: string,
    message: string,
    error?: unknown,
    extra?: Record<string, unknown>,
    resolutionHint?: string
  ): void {
    this.report(
      DiagnosticEventType.Warning,
      DiagnosticImportanceLevel.Medium,
      'Warning',
      module,
      errorCodeSuffix,
      message,
      error,
      extra,
      resolutionHint
    );
  }

  reportError(
    module: string,
    errorCodeSuffix: string,
    message: string,
    error?: unknown,
    extra?: Record<string, unknown>,
    resolutionHint?: string
  ): void {
    this.report(
      DiagnosticEventType.Error,
      DiagnosticImportanceLevel.High,
      'Error',
      module,
      errorCodeSuffix,
      message,
      error,
      extra,
      resolutionHint
    );
  }

  private report(
    eventType: DiagnosticEventType,
    importanceLevel: DiagnosticImportanceLevel,
    level: string,
    module: string,
    errorCodeSuffix: string,
    message: string,
    error?: unknown,
    extra?: Record<string, unknown>,
    resolutionHint?: string
  ): void {
    if (this.isReporting || !this.reporter) return;
    this.isReporting = true;

    try {
      const cleanModule = (module || 'General').trim();
      const fullModule = `${SAYYEHBAN_REACT_PACKAGE_NAME}.${cleanModule}`;
      const suffix = (errorCodeSuffix || (eventType === DiagnosticEventType.Warning ? 'WARNING' : 'ERROR'))
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_]/g, '_');
      const errorCode = `SBREACT_PKG_${suffix}`;
      const hostServiceName = this.options?.serviceName || SAYYEHBAN_REACT_PACKAGE_NAME;
      const languageCode = this.options?.defaultLanguageCode || 'fa';
      const title =
        eventType === DiagnosticEventType.Warning
          ? `[Package: ${SAYYEHBAN_REACT_PACKAGE_NAME}] هشدار در ${cleanModule}`
          : `[Package: ${SAYYEHBAN_REACT_PACKAGE_NAME}] خطا در ${cleanModule}`;
      const errObj = error instanceof Error ? error : undefined;
      const finalMessage =
        message || errObj?.message || (typeof error === 'string' ? error : 'Package diagnostic event');
      const stackTrace = errObj?.stack || null;

      const propertiesJson = JSON.stringify({
        ErrorOrigin: 'Package',
        PackageName: SAYYEHBAN_REACT_PACKAGE_NAME,
        PackageVersion: SAYYEHBAN_REACT_PACKAGE_VERSION,
        HostServiceName: hostServiceName,
        Module: fullModule,
        ...(extra || {}),
      });

      this.reporter.captureDiagnosticLog({
        errorCode,
        serviceName: hostServiceName,
        eventType,
        importanceLevel,
        isDeletable: eventType === DiagnosticEventType.Warning,
        languageCode,
        title,
        message: finalMessage,
        resolutionHint:
          resolutionHint ||
          'این رویداد از درون پکیج @sayyehban/sayyehbantools گزارش شده است؛ ورودی‌ها و وضعیت مرورگر را بررسی کنید.',
        stackTrace,
        logLevel: level,
        sourceContext: fullModule,
        moduleName: fullModule,
        propertiesJson,
      });

      this.reporter.captureSerilogEvent({
        level,
        serviceName: hostServiceName,
        errorCode,
        messageTemplate: '[Package: {PackageName}] {Module}: {Message}',
        message: `${title} - ${finalMessage}`,
        exception: stackTrace,
        sourceContext: fullModule,
        moduleName: fullModule,
        propertiesJson,
      });
    } catch {
      // Prevent diagnostics failures from breaking host execution
    } finally {
      this.isReporting = false;
    }
  }
}

export const packageDiagnosticsBridge = new PackageDiagnosticsBridge();
