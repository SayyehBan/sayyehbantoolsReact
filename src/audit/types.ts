export enum AuditImportanceLevel {
  Normal = 1,
  Important = 2,
  Critical = 3,
}

export enum AuditApprovalStatus {
  Pending = 0,
  Approved = 1,
  Rejected = 2,
}

export interface AuditEndpointsConfig {
  recordImportantAction?: string;
  getPaged?: string;
  getByIpSummary?: string;
  setApproval?: string;
}

export interface AuditClientConfig {
  /** Base URL of the service hosting AuditLogs endpoints (e.g. "http://localhost:8095" or "/api") */
  apiBaseUrl?: string | (() => string);
  /** Optional custom path mapping (defaults to API_Language's api/AuditLogs/* routes) */
  endpoints?: AuditEndpointsConfig;
  /** Default service code tagged on logged actions (e.g. "react-api-language") */
  serviceCode?: string;
  /** Optional JWT bearer token or resolver */
  token?: string | (() => string | null | undefined);
  /** Extra HTTP headers */
  headers?: Record<string, string>;
  /** Custom fetch function */
  fetcher?: typeof fetch;
  /** Optional actor resolver (e.g. from Redux auth state) */
  getActor?: () => { userId?: string | null; userName?: string | null } | null | undefined;
  /** Optional language resolver (defaults to localStorage/document lang) */
  getLanguageCode?: () => string;
  /** Also mirror important actions into SayehBanDiagnosticsClient if active (default: true) */
  forwardToDiagnostics?: boolean;
}

export interface ImportantActionInput {
  /** Only Important (2) or Critical (3) actions are recorded; Normal (1) is skipped */
  importanceLevel?: AuditImportanceLevel | 2 | 3;
  actionType: string;
  entityType: string;
  entityKey: string;
  summary: string;
  serviceCode?: string;
  beforeState?: unknown;
  afterState?: unknown;
  metadata?: unknown;
  actorUserId?: string | null;
  actorUserName?: string | null;
  clientIp?: string | null;
  localIp?: string | null;
  countryCode?: string | null;
  countryName?: string | null;
  city?: string | null;
  languageCode?: string | null;
  requestPath?: string | null;
  httpMethod?: string | null;
  requiresApproval?: boolean;
  isApproved?: boolean;
  approvedBy?: string | null;
  approvalNote?: string | null;
}

export interface AuditLogRecordResult {
  auditId: number;
  code: number;
  message: string;
}

export interface AuditLogItem {
  auditId: number;
  serviceCode: string;
  importanceLevel: number;
  actionType: string;
  entityType: string;
  entityKey: string;
  summary: string;
  beforeStateJson?: string | null;
  afterStateJson?: string | null;
  metadataJson?: string | null;
  actorUserId?: string | null;
  actorUserName?: string | null;
  clientIp: string;
  localIp?: string | null;
  countryCode?: string | null;
  countryName?: string | null;
  city?: string | null;
  userAgent?: string | null;
  browser?: string | null;
  os?: string | null;
  deviceType?: string | null;
  clientPlatform?: string | null;
  languageCode?: string | null;
  requestPath?: string | null;
  httpMethod?: string | null;
  requiresApproval: boolean;
  approvalStatus: number;
  isApproved: boolean;
  approvedBy?: string | null;
  approvedByIp?: string | null;
  approvalNote?: string | null;
  approvedAtUtc?: string | null;
  occurredAtUtc: string;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
}

export interface AuditLogPagedQuery {
  serviceCode?: string;
  actionType?: string;
  entityType?: string;
  clientIp?: string;
  actorUserName?: string;
  approvalFilter?: 'all' | 'pending' | 'approved' | 'rejected';
  importance?: number;
  search?: string;
  fromUtc?: string;
  toUtc?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface AuditLogPagedResult {
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  items: AuditLogItem[];
}

export interface AuditLogIpSummaryMetrics {
  clientIp: string;
  totalActions: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  criticalCount: number;
  firstActionAtUtc?: string | null;
  lastActionAtUtc?: string | null;
  countryCode?: string | null;
  countryName?: string | null;
  city?: string | null;
  actorsCsv?: string | null;
}

export interface AuditLogIpSummaryResponse {
  summary: AuditLogIpSummaryMetrics;
  recentActions: AuditLogItem[];
}

export interface AuditLogApprovalRequest {
  auditId: number;
  isApproved: boolean;
  approvedBy?: string | null;
  approvalNote?: string | null;
}

export interface AuditLogApprovalResult {
  message: { code: number; message: string };
  data?: AuditLogItem | null;
}

export interface EntityHistoryEndpointsConfig {
  record?: string;
  getPaged?: string;
  getByIpSummary?: string;
  setApproval?: string;
}

export interface EntityHistoryRecordInput {
  historyTable: string;
  entityId?: number;
  entityKey: string;
  actionType: string;
  changesDescription: string;
  languageCode?: string | null;
  serviceTagId?: number | null;
  serviceCode?: string | null;
  fromText?: string | null;
  toText?: string | null;
  fromBool?: boolean | null;
  toBool?: boolean | null;
  extraLabel?: string | null;
  snapshot?: unknown;
  clientIp?: string | null;
  actorUserId?: string | null;
  actorUserName?: string | null;
  requiresApproval?: boolean;
  isApproved?: boolean;
  approvedBy?: string | null;
  approvalNote?: string | null;
}

export interface EntityHistoryItem {
  historyTable: string;
  sourceTable: string;
  historyId: number;
  entityId: number;
  entityKey: string;
  languageCode?: string | null;
  serviceCode?: string | null;
  actionType: string;
  fromValue?: string | null;
  toValue?: string | null;
  changesDescription: string;
  snapshotJson?: string | null;
  clientIp: string;
  actorUserId?: string | null;
  actorUserName?: string | null;
  userAgent?: string | null;
  browser?: string | null;
  os?: string | null;
  deviceType?: string | null;
  requiresApproval: boolean;
  approvalStatus: number;
  isApproved: boolean;
  approvedBy?: string | null;
  approvedByIp?: string | null;
  approvalNote?: string | null;
  approvedAtUtc?: string | null;
  actionDateUtc: string;
}

export interface EntityHistoryPagedQuery {
  historyTable?: string;
  actionType?: string;
  clientIp?: string;
  actorUserName?: string;
  approvalFilter?: 'all' | 'pending' | 'approved' | 'rejected';
  search?: string;
  fromUtc?: string;
  toUtc?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface EntityHistoryPagedResult {
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  items: EntityHistoryItem[];
}

export interface EntityHistoryIpSummaryMetrics {
  clientIp: string;
  totalActions: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  firstActionAtUtc?: string | null;
  lastActionAtUtc?: string | null;
  actorsCsv?: string | null;
}

export interface EntityHistoryIpSummaryResponse {
  summary: EntityHistoryIpSummaryMetrics;
  recentActions: EntityHistoryItem[];
}

export interface EntityHistoryApprovalRequest {
  historyTable: string;
  historyId: number;
  isApproved: boolean;
  approvedBy?: string | null;
  approvalNote?: string | null;
}

