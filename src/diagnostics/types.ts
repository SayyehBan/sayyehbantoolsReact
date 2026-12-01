export enum DiagnosticEventType {
  Error = 1,
  Warning = 2,
  Info = 3,
}

export enum DiagnosticImportanceLevel {
  Low = 1,
  Medium = 2,
  High = 3,
  Critical = 4,
}

export type DiagnosticOrigin = 'Package' | 'HostProject';

export type DiagnosticLogLevel = 'Verbose' | 'Debug' | 'Information' | 'Warning' | 'Error' | 'Fatal';

export interface DiagnosticOriginInfo {
  errorOrigin: DiagnosticOrigin;
  packageName?: string;
  detectedModuleName?: string;
  isPackageOrigin: boolean;
}

export interface DiagnosticLogCaptureItem {
  actionFlag?: string;
  errorCode?: string;
  serviceName: string;
  eventType: number;
  importanceLevel: number;
  isDeletable?: boolean;
  languageCode?: string;
  title?: string;
  message: string;
  resolutionHint?: string | null;
  stackTrace?: string | null;
  requestPath?: string | null;
  httpMethod?: string | null;
  httpStatusCode?: number | null;
  correlationId?: string | null;
  clientIp?: string | null;
  environmentName?: string | null;
  logLevel?: string | null;
  sourceContext?: string | null;
  messageTemplate?: string | null;
  machineName?: string | null;
  propertiesJson?: string | null;
  platformName?: string | null;
  technologyName?: string | null;
  programmingLanguageName?: string | null;
  applicationName?: string | null;
  moduleName?: string | null;
  appVersion?: string | null;
  occurredAt?: string;
}

export interface SerilogIngestCaptureItem {
  level: string;
  serviceName: string;
  errorCode?: string | null;
  messageTemplate?: string | null;
  message: string;
  exception?: string | null;
  sourceContext?: string | null;
  requestPath?: string | null;
  httpMethod?: string | null;
  httpStatusCode?: number | null;
  correlationId?: string | null;
  clientIp?: string | null;
  environmentName?: string | null;
  machineName?: string | null;
  propertiesJson?: string | null;
  occurredAt?: string;
  platformName?: string | null;
  technologyName?: string | null;
  programmingLanguageName?: string | null;
  applicationName?: string | null;
  moduleName?: string | null;
  appVersion?: string | null;
}

export interface DiagnosticCodeSeedItem {
  actionFlag?: string;
  errorCode: string;
  serviceName?: string;
  eventType: number;
  importanceLevel: number;
  isDeletable?: boolean;
  languageCode?: string;
  title: string;
  description?: string | null;
  resolutionSteps?: string | null;
  isActive?: boolean;
}

export interface DiagnosticsClientOptions {
  enabled?: boolean;
  gatewayBaseUrl?: string | (() => string);
  diagnosticsRoutePrefix?: string | (() => string);
  useSignalR?: boolean;
  signalR?: any;
  getAccessToken?: () => string | null | undefined;
  fallbackToHttpWhenSignalRDisconnected?: boolean;
  serviceName: string;
  applicationName?: string;
  platformName?: string;
  technologyName?: string;
  programmingLanguageName?: string;
  appVersion?: string;
  environmentName?: string;
  defaultLanguageCode?: string;
  errorCodePrefix?: string;
  minimumLevel?: DiagnosticLogLevel;
  forwardLogsToDiagnosticLogs?: boolean;
  captureGlobalErrors?: boolean;
  captureUnhandledRejections?: boolean;
  captureConsoleErrorsAndWarnings?: boolean;
  captureHttpStatusErrorsAndWarnings?: boolean;
  captureSlowRequests?: boolean;
  slowRequestThresholdMs?: number;
  autoSeedDiagnosticCodes?: boolean;
  batchSize?: number;
  flushIntervalMs?: number;
  maxQueueCapacity?: number;
  excludedPaths?: string[];
  startupCodes?: DiagnosticCodeSeedItem[];
}

export interface DiagnosticsReporter {
  captureDiagnosticLog: (item: Partial<DiagnosticLogCaptureItem> & { message: string }) => void;
  captureSerilogEvent: (item: Partial<SerilogIngestCaptureItem> & { message: string }) => void;
  seedDiagnosticCodes: (codes: DiagnosticCodeSeedItem[]) => Promise<void>;
}
