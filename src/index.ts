// Languages & validation
export {
  SUPPORTED_LANGUAGES,
  SUPPORTED_LANGUAGES_FALLBACK,
  findLanguage,
  isSupportedLanguage,
  getLanguageDirection,
  type LanguageInfo,
  type FallbackLanguageRecord,
} from './languages/supportedLanguages';
export {
  normalizeLanguageCode,
  isValidLanguageCodeFormat,
  validateLanguageCodeFormat,
} from './languages/validateLanguage';
export {
  normalizeLanguageSearchText,
  buildTranslationLanguageOptions,
  type TranslationLanguageRecord,
  type TranslationLanguageOption,
  type BuildTranslationLanguageOptionsParams,
  type BuildTranslationLanguageOptionsResult,
} from './languages/translationLanguageOptions';

// String, number, IP & SQL converters
export {
  toEnglishDigits,
  toNativeDigits,
  normalizeByLanguage,
  cleanString,
  en2Fa,
  fa2En,
  fixPersianChars,
  toNumeric,
  toCurrency,
  stripHtml,
  slug,
  removeSlug,
  hasValue,
  nullIfEmpty,
  cleanCellValue,
  anonymousIP,
  removeSeparators,
  cleanForSql,
  escapeSingleQuote,
} from './converters/stringExtensions';
export {
  numberToPersianWords,
  formatNumberWithCommas,
} from './converters/numberToWords';
export {
  isValidIPAddress,
  ipToNumber,
  numberToIPAddress,
} from './converters/ipExtensions';

// Shahanshahi & multi-country/locale Date/Time engine
export {
  SHAHANSHAHI_OFFSET,
  PERSIAN_MONTH_NAMES,
  PERSIAN_WEEKDAY_NAMES,
  SHAHANSHAHI_WEEKDAY_NAMES,
  gregorianToJalali,
  jalaliToGregorian,
  isJalaliLeapYear,
  getJalaliMonthLength,
  parseDateInput,
  getShahanshahiDateParts,
  getShahanshahiYear,
  miladiToShahanshahi,
  shahanshahiToMiladi,
  miladiToShamsi,
  shamsiToMiladi,
  getPersianOccasion,
  type JalaliDateParts,
  type ShahanshahiDateParts,
  type ShahanshahiFormatType,
  type ShahanshahiFormatOptions,
} from './dateTime/shahanshahi';
export {
  parseUtcDateInput,
  getLanguageTimeZone,
  formatUtcIso,
  formatLocalizedDateTime,
  formatDateTime,
  formatDate,
  formatTime,
  getLocalizedYear,
  type LocalizedDateTimeOptions,
} from './dateTime/localeDateTime';
export {
  fetchCalendarDayBanner,
  fetchCalendarDayBannerInfo,
  fetchCalendarDayInfo,
  fetchCalendarMonth,
  formatCalendarBannerText,
  type CalendarOccasionScope,
  type CalendarHolidayType,
  type CalendarOccasionMood,
  type CalendarOccasionItem,
  type CalendarDayInfo,
  type CalendarDayBannerData,
  type CalendarMonthView,
  type CalendarApiRequestOptions,
} from './dateTime/calendarApi';

// Math & Calculator
export { Calculator } from './math/calculator';

// Code Generators & Validators
export {
  IRAN_COUNTRY_CODE,
  LEGACY_EXTENSION,
  calculateControlDigit10,
  calculateControlDigits20,
  isValidNationalCode,
  generateRandomNationalCode,
  generateRoundNationalCode,
  generateRandomNationalCode20,
  generateRoundNationalCode20,
  convertNationalCodeTo20,
  convertNationalCodeTo10,
  isConvertedFrom10,
  getNationalCodeLocation,
  getNationalCodeCountry,
  formatNationalCode,
} from './generators/nationalCode';
export { isValidLegalNationalID } from './generators/legalNationalId';
export {
  isValidSayyehBanCode,
  generateRandomSayyehBanCode,
  generateRoundSayyehBanCode,
} from './generators/sayyehBanCode';
export {
  generateUniqueNumber,
  generate16ValueRandom,
} from './generators/randomValues';

// General Utilities
export {
  DEFAULT_PAGE_SIZE_OPTIONS,
  buildPaginationTokens,
  createPager,
  paginateArray,
  type PaginationToken,
  type PagerResult,
} from './utilities/pager';
export {
  isValidHierarchyPath,
  validateHierarchyPath,
} from './utilities/hierarchyValidator';
export {
  DOCUMENT_NUMBER_FORMATS,
  getDocumentNumberPrefix,
  getDocumentNumberSample,
  getDocumentNumberTitle,
  type DocumentNumberFormat,
} from './utilities/documentNumber';
export { computeSha256Hex, isWeakPassword } from './utilities/passwordSecurity';
export {
  getHttpStatusColor,
  getSerilogLevelColor,
  extractApiErrorMessage,
  type MuiChipColor,
} from './utilities/apiErrors';
export {
  createVersionManager,
  type VersionManagerConfig,
} from './utilities/versionManager';
export {
  buildExcelXml,
  exportRowsToExcel,
  type ExcelExportColumn,
  type ExportRowsToExcelOptions,
} from './utilities/excelExport';

// Online Diagnostics, Error/Warning Tracking & Serilog-Compatible Client
export {
  DiagnosticEventType,
  DiagnosticImportanceLevel,
  SAYYEHBAN_REACT_PACKAGE_NAME,
  SAYYEHBAN_REACT_PACKAGE_VERSION,
  createStandardFrontendCodes,
  classifyDiagnosticOrigin,
  formatTitleWithOrigin,
  mergeOriginProperties,
  packageDiagnosticsBridge,
  SayehBanDiagnosticsClient,
  initSayehBanDiagnostics,
  getSayehBanDiagnostics,
  shutdownSayehBanDiagnostics,
  DiagnosticsProvider,
  DiagnosticsErrorBoundary,
  useDiagnostics,
  type DiagnosticOrigin,
  type DiagnosticLogLevel,
  type DiagnosticOriginInfo,
  type DiagnosticLogCaptureItem,
  type SerilogIngestCaptureItem,
  type DiagnosticCodeSeedItem,
  type DiagnosticsClientOptions,
  type DiagnosticsReporter,
  type DiagnosticsProviderProps,
  type DiagnosticsErrorBoundaryProps,
} from './diagnostics';

// React Hooks
export { useDebounce } from './hooks/useDebounce';
export { useLocalStorage } from './hooks/useLocalStorage';
export { useLocalizedDateTime, useLiveClock } from './hooks/useLocalizedDateTime';
export {
  useCalendarDayBanner,
  type UseCalendarDayBannerResult,
} from './hooks/useCalendarDayBanner';
export { useDocumentDirection } from './hooks/useDocumentDirection';

// Important Activity Audit History by IP (with Approval)
export {
  AuditImportanceLevel,
  AuditApprovalStatus,
  isImportantAuditLevel,
  detectBrowserSummary,
  buildAuditContextHeaders,
  recordImportantActionWithConfig,
  fetchAuditLogsPaged,
  fetchAuditByIpSummary,
  setAuditLogApproval,
  getApprovalStatusMeta,
  SayehBanAuditClient,
  initSayehBanAudit,
  getSayehBanAudit,
  recordImportantAction,
  recordEntityHistory,
  fetchEntityHistoryPaged,
  fetchEntityHistoryByIpSummary,
  setEntityHistoryApproval,
  localizeAuditText,
  type AuditTranslateFn,
  type AuditEndpointsConfig,
  type AuditClientConfig,
  type ImportantActionInput,
  type AuditLogRecordResult,
  type AuditLogItem,
  type AuditLogPagedQuery,
  type AuditLogPagedResult,
  type AuditLogIpSummaryMetrics,
  type AuditLogIpSummaryResponse,
  type AuditLogApprovalRequest,
  type AuditLogApprovalResult,
  type EntityHistoryEndpointsConfig,
  type EntityHistoryRecordInput,
  type EntityHistoryItem,
  type EntityHistoryPagedQuery,
  type EntityHistoryPagedResult,
  type EntityHistoryIpSummaryMetrics,
  type EntityHistoryIpSummaryResponse,
  type EntityHistoryApprovalRequest,
} from './audit';

// Pure React Animated Components
export { Search, type SearchProps } from './components/Search';
export {
  LocalizedDateTime,
  type LocalizedDateTimeProps,
} from './components/LocalizedDateTime';
export {
  CalendarDayBanner,
  type CalendarDayBannerProps,
} from './components/CalendarDayBanner';
export {
  CalendarOccasionEffects,
  type CalendarOccasionEffectsProps,
} from './components/CalendarOccasionEffects';
export { ensureSayyehBanAnimations } from './components/animations/styles';
export {
  AnimatedClearField,
  type AnimatedClearFieldProps,
} from './components/animations/AnimatedClearField';
export {
  AnimatedSaveTransfer,
  type AnimatedSaveTransferProps,
} from './components/animations/AnimatedSaveTransfer';
export {
  StrikeReplaceValue,
  type StrikeReplaceValueProps,
} from './components/animations/StrikeReplaceValue';
export {
  PaperShredder,
  PaperShredderTableRow,
  DustDisintegration,
  DustDisintegrationTableRow,
  type PaperShredderProps,
  type PaperShredderTableRowProps,
} from './components/animations/PaperShredder';
export {
  AnimatedCrudWorkspace,
  type CrudColumn,
  type AnimatedCrudWorkspaceProps,
} from './components/animations/AnimatedCrudWorkspace';

// Database-driven SQL i18next adapter & missing key reporter
export {
  createSqlI18nextBackendConfig,
  createSqlI18nextPostProcessor,
  resolveI18nText,
  extractI18nPlaceholders,
  setDbDefaultParamsCache,
  getDbDefaultParams,
  reportMissingI18nKey,
  extractMissingParamNames,
  isStrictMissingI18nMode,
  type SqlI18nextBackendOptions,
} from './i18n/sqlI18next';
export {
  fixUtf8Mojibake,
  resolveBackendMessage,
  detectActiveUiLanguage,
  type ResolveBackendMessageOptions,
  type BackendMessageMappingRule,
} from './i18n/backendMessageLocalizer';

// Direct multi-provider AI translation client (Gemini, ChatGPT, Grok, DeepSeek, Custom)
export {
  AI_PROVIDER_PRESETS,
  DEFAULT_AI_PROFILES_STORAGE_KEY,
  createAiProfile,
  detectLocalOllama,
  detectLocalUnsloth,
  loadAiProfiles,
  saveAiProfiles,
  resolveItemSourceText,
  parseStrictAiJsonDictionary,
  testAiConnection,
  translateItemsDirect,
  saveAiTranslationsToLanguageDb,
  fetchLanguageDbKeysForAgent,
  type SaveAiTranslationsToLanguageDbOptions,
  type AiProviderType,
  type AiAuthMode,
  type AiProviderPreset,
  type AiAgentProfile,
  type OllamaDetectionResult,
  type UnslothDetectionResult,
  type AiTranslationInputItem,
  type AiTranslatedEntryResult,
  type AiConnectionTestResult,
  type AiDirectTranslateOptions,
  type AiDirectTranslateResult,
} from './ai/aiTranslationClient';

// Persian Poetry & Wisdom shared client helpers
export {
  fetchRandomPersianPoetry,
  fetchPoetryWorkFullById,
  fetchPoetProfileById,
  resolvePoetImageUrl,
  type RandomPoetryVerseItem,
  type RandomPersianPoetryItem,
  type PoetProfileSummary,
  type PoetryFetchOptions,
} from './utilities/poetryApi';

// Countries, CountryLanguages, TimeZones & PhoneCodes shared API client
export {
  resolveLanguageApiBaseUrl,
  fetchCountries,
  searchCountriesRemote,
  fetchCountryLanguages,
  fetchCountryTimeZones,
  fetchCountryPhoneCodes,
  fetchCountriesByIds,
  fetchLanguagesWithCountries,
  getTimeZoneUtcOffsetLabel,
  type CountrySpokenLanguageItem,
  type CountryInfoItem,
  type CountryTimeZoneItem,
  type CountryPhoneCodeItem,
  type LanguageWithCountryItem,
} from './languages/countryApi';
