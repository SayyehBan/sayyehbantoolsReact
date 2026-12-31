import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Calculator,
  SUPPORTED_LANGUAGES,
  findLanguage,
  getLanguageDirection,
  normalizeLanguageSearchText,
  buildTranslationLanguageOptions,
  normalizeByLanguage,
  toEnglishDigits,
  toNativeDigits,
  numberToPersianWords,
  ipToNumber,
  numberToIPAddress,
  isValidIPAddress,
  miladiToShahanshahi,
  shahanshahiToMiladi,
  miladiToShamsi,
  shamsiToMiladi,
  formatDateTime,
  formatDate,
  formatTime,
  formatUtcIso,
  parseUtcDateInput,
  getLanguageTimeZone,
  getLocalizedYear,
  getPersianOccasion,
  AuditImportanceLevel,
  SayehBanAuditClient,
  detectBrowserSummary,
  recordEntityHistory,
  fetchEntityHistoryPaged,
  setEntityHistoryApproval,
  localizeAuditText,
  fixUtf8Mojibake,
  resolveBackendMessage,
  fetchCalendarDayBanner,
  createSqlI18nextBackendConfig,
  createSqlI18nextPostProcessor,
  resolveI18nText,
  setDbDefaultParamsCache,
  extractMissingParamNames,
  createAiProfile,
  translateItemsDirect,
  isValidNationalCode,
  generateRandomNationalCode,
  generateRoundNationalCode,
  generateRandomNationalCode20,
  convertNationalCodeTo20,
  convertNationalCodeTo10,
  isValidLegalNationalID,
  isValidSayyehBanCode,
  generateRandomSayyehBanCode,
  generateUniqueNumber,
  generate16ValueRandom,
  createPager,
  buildPaginationTokens,
  DEFAULT_PAGE_SIZE_OPTIONS,
  isValidHierarchyPath,
  getDocumentNumberPrefix,
  computeSha256Hex,
  isWeakPassword,
  cleanForSql,
  SayehBanDiagnosticsClient,
  createStandardFrontendCodes,
  classifyDiagnosticOrigin,
  packageDiagnosticsBridge,
  resolveLanguageApiBaseUrl,
  fetchCountries,
  fetchCountryTimeZones,
  fetchCountryPhoneCodes,
  fetchLanguagesWithCountries,
  getTimeZoneUtcOffsetLabel,
  buildExcelXml,
} from '../dist/index.mjs';
import {
  sanitizeSmartInput,
  getSmartUnformattedValue,
  isValidIpV4,
  isValidIpV6,
  isValidIpAddress,
} from '../dist/mui/index.mjs';

describe('Languages & String Extensions', () => {
  it('supports 99 languages including fa (rtl) and en (ltr)', () => {
    assert.equal(SUPPORTED_LANGUAGES.length, 99);
    assert.equal(findLanguage('fa-IR')?.code, 'fa');
    assert.equal(getLanguageDirection('fa'), 'rtl');
    assert.equal(getLanguageDirection('en'), 'ltr');
    assert.equal(getLanguageDirection('ar'), 'rtl');
  });

  it('normalizes Persian/Arabic digits and characters', () => {
    assert.equal(toEnglishDigits('۱۲۳۴۵٠١٢'), '12345012');
    assert.equal(toNativeDigits('2585/09/09', 'fa'), '۲۵۸۵/۰۹/۰۹');
    assert.equal(normalizeByLanguage('علي كافي 123', 'fa', true), 'علی کافی ۱۲۳');
    assert.equal(cleanForSql("test' -- /*ok*/"), "test'' –– / ×ok× /");
  });

  it('converts numbers to Persian words and IPv4 to integer', () => {
    assert.equal(numberToPersianWords(0), 'صفر');
    assert.equal(numberToPersianWords(1250), 'یک هزار و دویست و پنجاه');
    assert.equal(isValidIPAddress('192.168.1.1'), true);
    assert.equal(isValidIPAddress('999.1.1.1'), false);
    const num = ipToNumber('192.168.0.1');
    assert.equal(numberToIPAddress(num), '192.168.0.1');
  });

  it('filters translation languages by Boolean showAllLanguages and builds multi-language search text', () => {
    const languages = [
      { languageCode: 'fa', languageCodeRegion: 'fa-IR', localizedLanguageNames: 'پارسی', textDirection: 'rtl' },
      { languageCode: 'en', languageCodeRegion: 'en-US', localizedLanguageNames: 'English', textDirection: 'ltr' },
      { languageCode: 'he', languageCodeRegion: 'he-IL', localizedLanguageNames: 'עברית', textDirection: 'rtl' },
    ];
    // Matches LanguagesCodeGetAll API payload where localizedLanguageNames is native and languageName is translated
    const localized = [
      { languageCode: 'fa', localizedLanguageNames: 'پارسی', languageName: 'پارسی' },
      { languageCode: 'en', localizedLanguageNames: 'English', languageName: 'انگلیسی' },
      { languageCode: 'he', localizedLanguageNames: 'עברית', languageName: 'عبری' },
    ];

    // Boolean = true -> show all languages, marking already translated ones
    const allMode = buildTranslationLanguageOptions({
      languages,
      localizedLanguages: localized,
      extraLocalizedLanguages: [{ languageCode: 'he', languageName: 'Hebrew' }],
      translatedLanguageCodes: ['fa-IR'],
      showAllLanguages: true,
    });
    assert.equal(allMode.totalCount, 3);
    assert.equal(allMode.translatedCount, 1);
    assert.equal(allMode.untranslatedCount, 2);
    assert.equal(allMode.options.length, 3);
    assert.equal(allMode.options.find((o) => o.code === 'fa')?.isTranslated, true);
    assert.equal(allMode.options.find((o) => o.code === 'he')?.isTranslated, false);

    // Search text covers native name, translated languageName, extraLocalizedLanguages, code, and region
    const heOpt = allMode.options.find((o) => o.code === 'he');
    assert.equal(heOpt?.nativeName, 'עברית');
    assert.equal(heOpt?.localizedName, 'عبری');
    assert.ok(heOpt?.searchText.includes('עברית'));
    assert.ok(heOpt?.searchText.includes('عبری'));
    assert.ok(heOpt?.searchText.includes('Hebrew'));
    assert.ok(heOpt?.searchText.includes('he-IL'));

    // Cross-keyboard Arabic/Persian normalization (ي/ك -> ی/ک)
    assert.equal(normalizeLanguageSearchText('انگليسي'), 'انگلیسی');

    // Boolean = false -> show only untranslated languages
    const untranslatedMode = buildTranslationLanguageOptions({
      languages,
      localizedLanguages: localized,
      translatedLanguageCodes: ['fa'],
      showAllLanguages: false,
    });
    assert.deepEqual(
      untranslatedMode.options.map((o) => o.code),
      ['en', 'he']
    );

    // When all languages are translated -> empty list in false mode
    const completeMode = buildTranslationLanguageOptions({
      languages,
      localizedLanguages: localized,
      translatedLanguageCodes: ['fa', 'en', 'he'],
      showAllLanguages: false,
    });
    assert.equal(completeMode.options.length, 0);
    assert.equal(completeMode.untranslatedCount, 0);
  });
});

describe('Shahanshahi & Multi-Locale Date/Time Engine', () => {
  it('converts 2026-11-30 to Shamsi 1405/09/09 and Shahanshahi 2585/09/09', () => {
    const dt = new Date('2026-11-30T03:06:13Z'); // 06:36:13 Asia/Tehran
    assert.equal(miladiToShamsi(dt, 'Asia/Tehran', false), '1405/09/09');
    assert.equal(miladiToShahanshahi(dt, { formatType: 1, persianDigits: false }), '2585/09/09');
    assert.equal(miladiToShahanshahi(dt, { formatType: 1, persianDigits: true }), '۲۵۸۵/۰۹/۰۹');
    assert.equal(miladiToShahanshahi(dt, { formatType: 2, persianDigits: true }), '۲۵۸۵/آذر/۰۹');

    const back = shahanshahiToMiladi('۲۵۸۵/۰۹/۰۹');
    assert.equal(back.toISOString().slice(0, 10), '2026-11-30');
    const backShamsi = shamsiToMiladi('1405/09/09');
    assert.equal(backShamsi.toISOString().slice(0, 10), '2026-11-30');
  });

  it('returns Shahanshahi & Iran time for fa and native locale/calendar for other countries', () => {
    const dt = new Date('2026-11-30T03:06:13Z');
    const faDateTime = formatDateTime(dt, 'fa');
    assert.equal(faDateTime, '۲۵۸۵/۰۹/۰۹ ۰۶:۳۶:۱۳');
    assert.equal(formatDate(dt, 'fa'), '۲۵۸۵/۰۹/۰۹');
    assert.equal(formatTime(dt, 'fa'), '۰۶:۳۶:۱۳');
    assert.equal(getLocalizedYear('fa', dt), '۲۵۸۵');

    const enDateTime = formatDateTime(dt, 'en');
    assert.match(enDateTime, /2026/);
    const jaDateTime = formatDateTime(dt, 'ja');
    assert.match(jaDateTime, /2026/);
    const thDateTime = formatDateTime(dt, 'th');
    assert.ok(thDateTime.length > 0);
  });

  it('returns Nowruz occasion', () => {
    const nowruz = shahanshahiToMiladi('2585/01/01');
    assert.equal(getPersianOccasion(nowruz, 'UTC'), 'سال نو');
  });
});

describe('Math, Generators, Validators, Utilities', () => {
  it('computes calculator operations', () => {
    assert.equal(Calculator.add(10, 20, 30), 60);
    assert.equal(Calculator.multiply(2, 3, 4), 24);
    assert.equal(Calculator.discount(1000, 15), 850);
    assert.equal(Calculator.taxation(1000, 9), 1090);
  });

  it('generates and validates 10-digit & 20-digit NationalCode, LegalID, SayyehBanCode', () => {
    const nc10 = generateRandomNationalCode();
    assert.equal(isValidNationalCode(nc10), true);
    const ncRound = generateRoundNationalCode('001');
    assert.equal(isValidNationalCode(ncRound), true);
    const nc20 = convertNationalCodeTo20(nc10);
    assert.equal(isValidNationalCode(nc20), true);
    assert.equal(convertNationalCodeTo10(nc20), nc10);
    assert.equal(isValidNationalCode(generateRandomNationalCode20()), true);

    assert.equal(isValidLegalNationalID('10101141695'), false); // invalid control
    const sbCode = generateRandomSayyehBanCode();
    assert.equal(isValidSayyehBanCode(sbCode), true);
    assert.equal(generateUniqueNumber().length, 8);
    assert.equal(generate16ValueRandom().length, 16);
  });

  it('validates hierarchy, pager, document number, password hash', async () => {
    assert.equal(isValidHierarchyPath('/'), true);
    assert.equal(isValidHierarchyPath('/1/2/3/'), true);
    assert.equal(isValidHierarchyPath('/1//2/'), false);

    const pager = createPager(95, 3, 10, 5);
    assert.equal(pager.totalPages, 10);
    assert.deepEqual(pager.pages, [1, 2, 3, 4, 5]);

    assert.deepEqual(DEFAULT_PAGE_SIZE_OPTIONS, [10, 25, 50, 100, 150, 200]);
    assert.deepEqual(buildPaginationTokens(4, 2, 5), [1, 2, 3, 4]);
    assert.deepEqual(buildPaginationTokens(5, 3, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(buildPaginationTokens(12, 1, 5), [1, 2, 3, 4, 'ellipsis-end', 12]);
    assert.deepEqual(buildPaginationTokens(12, 6, 5), [1, 'ellipsis-start', 5, 6, 7, 'ellipsis-end', 12]);
    assert.deepEqual(buildPaginationTokens(12, 12, 5), [1, 'ellipsis-start', 9, 10, 11, 12]);

    const prefix = getDocumentNumberPrefix(2, new Date('2026-11-30T12:00:00Z'), 'shahanshahi');
    assert.equal(prefix, '258509');

    const h = await computeSha256Hex('123456');
    assert.equal(h.length, 64);
    assert.equal(await isWeakPassword('123456'), true);
  });
});

describe('Online Diagnostics & Origin Classification', () => {
  it('generates standard frontend diagnostic codes and classifies package vs host origin', () => {
    const codes = createStandardFrontendCodes('react-api-gateway', 'GWUI', 'fa');
    assert.ok(codes.some((c) => c.errorCode === 'GWUI_UNHANDLED_ERROR'));
    assert.ok(codes.some((c) => c.errorCode === 'SBREACT_PKG_ERROR'));

    const hostOrigin = classifyDiagnosticOrigin({
      error: new Error('Host error\n    at RoutesPage (src/features/routes/RoutesPage.jsx:10:5)'),
      moduleName: 'RoutesPage',
    });
    assert.equal(hostOrigin.errorOrigin, 'HostProject');
    assert.equal(hostOrigin.isPackageOrigin, false);

    const pkgOrigin = classifyDiagnosticOrigin({
      error: new Error('Pkg error\n    at node_modules/@sayyehban/sayyehbantools/dist/index.mjs:10:5'),
      moduleName: 'EntityTranslationsDialog',
    });
    assert.equal(pkgOrigin.errorOrigin, 'Package');
    assert.equal(pkgOrigin.packageName, '@sayyehban/sayyehbantools');
    assert.equal(pkgOrigin.isPackageOrigin, true);
  });

  it('queues host and package diagnostic events cleanly in SayehBanDiagnosticsClient', () => {
    const capturedLogs = [];
    const capturedSerilog = [];
    const client = new SayehBanDiagnosticsClient({
      serviceName: 'react-test-app',
      errorCodePrefix: 'TESTUI',
      useSignalR: false,
      fallbackToHttpWhenSignalRDisconnected: false,
    });

    const origDiag = client.captureDiagnosticLog.bind(client);
    const origSerilog = client.captureSerilogEvent.bind(client);
    client.captureDiagnosticLog = (item) => {
      capturedLogs.push(item);
      origDiag(item);
    };
    client.captureSerilogEvent = (item) => {
      capturedSerilog.push(item);
      origSerilog(item);
    };

    packageDiagnosticsBridge.registerReporter(client, { serviceName: 'react-test-app' });
    packageDiagnosticsBridge.reportWarning('TestModule', 'TEST_WARN', 'Internal package warning');
    client.captureHttpSignal({
      url: '/api/Routes/GetAll',
      method: 'GET',
      statusCode: 500,
      elapsedMs: 120,
      errorMessage: 'Server failure',
    });
    client.captureHttpSignal({
      url: '/diagnostics/api/DiagnosticLogs/BulkMerge',
      method: 'POST',
      statusCode: 500,
      elapsedMs: 50,
    });
    packageDiagnosticsBridge.unregisterReporter(client);

    assert.equal(capturedLogs.length, 2);
    assert.equal(capturedLogs[0].errorCode, 'SBREACT_PKG_TEST_WARN');
    assert.equal(capturedLogs[1].errorCode, 'TESTUI_HTTP_500');
    assert.equal(capturedSerilog.length, 1);
    assert.equal(client.isExcludedPath('/diagnostics/api/DiagnosticLogs/BulkMerge'), true);
    client.dispose();
  });

  it('fetches formatted calendar day banner from API_Calendar with a single call', async () => {
    const mockFetch = async (url) => {
      assert.ok(String(url).includes('/api/Calendar/GetDayBanner?languageCode=fa'));
      return {
        ok: true,
        json: async () => ({
          languageCode: 'fa',
          countryNameId: 103,
          calendarType: 'Shahanshahi',
          formattedDate: '2585/09/25',
          formattedDateNativeDigits: '۲۵۸۵/۰۹/۲۵',
          nationalOccasion: 'روز پژوهش و فناوری',
          globalOccasion: null,
          isWeeklyHoliday: false,
          isCeremonialHoliday: false,
          isHoliday: false,
          holidayTypeTitle: 'عادی',
          occasionScopeTitle: 'کشوری',
          bannerText: 'تاریخ 2585/09/25 روز پژوهش و فناوری',
          bannerTextNativeDigits: 'تاریخ ۲۵۸۵/۰۹/۲۵ روز پژوهش و فناوری',
          utcTimestamp: '2026-12-16T00:00:00Z',
        }),
      };
    };

    const banner = await fetchCalendarDayBanner('http://localhost:8098', 'fa', {
      fetcher: mockFetch,
    });
    assert.equal(banner, 'تاریخ 2585/09/25 روز پژوهش و فناوری');
  });

  it('extracts parameterized missing options and creates SQL i18next config', () => {
    const paramNames = extractMissingParamNames({
      defaultValue: 'fallback',
      ns: 'translation',
      count: 3,
      start: 1,
      end: 10,
      label: 'items',
    });
    assert.deepEqual(paramNames, ['start', 'end', 'label']);

    const cfg = createSqlI18nextBackendConfig({
      getGatewayUrl: () => 'http://localhost:8095/',
      serviceCode: 'react-api-gateway',
      appVersion: '1.1.1',
    });
    const url = cfg.loadPath(['ar']);
    assert.match(url, /^http:\/\/localhost:8095\/api\/I18nTranslations\/I18nextBundle\?serviceCode=react-api-gateway&languageCode=ar&mode=fallback/);
  });

  it('resolves parameters from both database defaults and runtime code overrides', () => {
    setDbDefaultParamsCache('react-test', {
      welcome_msg: { brand: 'سایه‌بان', count: '10' },
    });
    const processor = createSqlI18nextPostProcessor('react-test');
    const out = processor.process('سلام {{user}} به {brand} ({{count}})', 'welcome_msg', {
      user: 'رضا',
      count: 42,
    });
    assert.equal(out, 'سلام رضا به سایه‌بان (42)');
    assert.equal(resolveI18nText('Hi {name}', { name: 'Sara' }), 'Hi Sara');
  });

  it('translates directly via Grok, DeepSeek, Gemini, and ChatGPT without intermediary', async () => {
    const deepseek = createAiProfile('deepseek', { apiKey: 'ds-key-test' });
    const mockFetch = async (url, init) => {
      assert.ok(String(url).includes('api.deepseek.com/v1/chat/completions'));
      const body = JSON.parse(init.body);
      assert.ok(body.messages[0].content.includes('Formal UI'));
      return {
        ok: true,
        text: async () =>
          JSON.stringify({
            choices: [{ message: { content: '{"hello":"مرحبا {{user}}"}' } }],
          }),
      };
    };

    const res = await translateItemsDirect(deepseek, {
      sourceLanguage: 'fa',
      targetLanguages: ['ar'],
      customPrompt: 'Formal UI',
      items: [{ key: 'hello', text: 'سلام {{user}}' }],
      fetcher: mockFetch,
    });

    assert.equal(res.success, true);
    assert.equal(res.entries.length, 1);
    assert.equal(res.entries[0].translatedText, 'مرحبا {{user}}');
    assert.equal(res.entries[0].placeholderValid, true);
  });

  it('parses timezone-less SQL/ISO timestamps strictly as UTC and converts to target country timezone & language', () => {
    const parsed = parseUtcDateInput('2026-11-30T03:06:13.1234567');
    assert.equal(parsed?.toISOString(), '2026-11-30T03:06:13.123Z');
    assert.equal(formatUtcIso('2026-11-30 03:06:13'), '2026-11-30T03:06:13.000Z');

    // Iran (fa -> Asia/Tehran +03:30 => 06:36:13)
    assert.equal(formatDateTime('2026-11-30T03:06:13.1234567', 'fa'), '۲۵۸۵/۰۹/۰۹ ۰۶:۳۶:۱۳');
    assert.equal(getLanguageTimeZone('fa'), 'Asia/Tehran');
    assert.equal(getLanguageTimeZone('en-GB'), 'Europe/London');
    assert.equal(getLanguageTimeZone('de'), 'Europe/Berlin');
    assert.equal(getLanguageTimeZone('ja'), 'Asia/Tokyo');

    // Japan (Asia/Tokyo +09:00 => 12:06:13)
    const jaStr = formatDateTime('2026-11-30T03:06:13', 'ja');
    assert.match(jaStr, /12:06:13/);
  });

  it('records only important audit actions by IP with approval workflow', async () => {
    const requests = [];
    const client = new SayehBanAuditClient({
      apiBaseUrl: 'http://localhost:8095',
      serviceCode: 'react-api-language',
      getActor: () => ({ userName: 'sayyehban_admin' }),
      forwardToDiagnostics: false,
      fetcher: async (url, init) => {
        requests.push({ url: String(url), method: init.method, body: init.body ? JSON.parse(init.body) : null });
        return {
          ok: true,
          text: async () => JSON.stringify({ auditId: 101, code: 200, message: 'OK' }),
        };
      },
    });

    // Normal/low-importance event must be skipped
    const skipped = await client.recordImportantAction({
      importanceLevel: AuditImportanceLevel.Normal,
      actionType: 'View',
      entityType: 'Page',
      entityKey: 'Dashboard',
      summary: 'Viewed dashboard',
    });
    assert.equal(skipped.code, 204);
    assert.equal(requests.length, 0);

    // Important action must be sent with actor & approval metadata
    const recorded = await client.recordImportantAction({
      importanceLevel: AuditImportanceLevel.Important,
      actionType: 'Update',
      entityType: 'TranslationKey',
      entityKey: 'common_save',
      summary: 'Updated translation key',
      requiresApproval: true,
    });
    assert.equal(recorded.auditId, 101);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].body.actorUserName, 'sayyehban_admin');
    assert.equal(requests[0].body.requiresApproval, true);
    assert.equal(requests[0].body.isApproved, false);

    const uaSummary = detectBrowserSummary('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36');
    assert.equal(uaSummary.browser, 'Chrome');
    assert.equal(uaSummary.os, 'Windows 10/11');
    assert.equal(uaSummary.deviceType, 'Desktop');
  });

  it('supports schema-resilient table-based *History recording, querying, and approval', async () => {
    const calls = [];
    const cfg = {
      apiBaseUrl: 'http://localhost:8095',
      getActor: () => ({ userName: 'db_admin' }),
      fetcher: async (url, init) => {
        calls.push({ url: String(url), method: init.method, body: init.body ? JSON.parse(init.body) : null });
        if (String(url).includes('GetPaged')) {
          return {
            ok: true,
            text: async () => JSON.stringify({ pageNumber: 1, pageSize: 15, totalCount: 1, items: [] }),
          };
        }
        return {
          ok: true,
          text: async () => JSON.stringify({ historyId: 55, code: 200, message: 'OK' }),
        };
      },
    };

    const rec = await recordEntityHistory(cfg, {
      historyTable: 'LanguagesCodeHistory',
      entityId: 1,
      entityKey: 'fa',
      actionType: 'Update',
      changesDescription: 'نام بومی: فارسی ← پارسی',
    });
    assert.equal(rec.historyId, 55);
    assert.equal(calls[0].body.historyTable, 'LanguagesCodeHistory');
    assert.equal(calls[0].body.actorUserName, 'db_admin');

    const paged = await fetchEntityHistoryPaged(cfg, { historyTable: 'LanguagesCodeHistory' });
    assert.equal(paged.totalCount, 1);

    await setEntityHistoryApproval(cfg, {
      historyTable: 'LanguagesCodeHistory',
      historyId: 55,
      isApproved: true,
    });
    assert.equal(calls[2].body.isApproved, true);
  });

  it('repairs Windows-1256 UTF-8 mojibake and localizes Diagnostics & Audit messages to active language', () => {
    const garbledBulk = 'طھط¹ط¯ط§ط¯ 10 ظ„ط§ع¯ ط¨ظ‡ ط³ط·ظ„ ط²ط¨ط§ظ„ظ‡ ظ…ظ†طھظ‚ظ„ ط´ط¯ (ظ‚ط§ط¨ظ„ ط¨ط§ط²غŒط§ط¨غŒ).';
    const fixedFa = fixUtf8Mojibake(garbledBulk);
    assert.equal(fixedFa, 'تعداد 10 لاگ به سطل زباله منتقل شد (قابل بازیابی).');

    const localizedEn = resolveBackendMessage(garbledBulk, { languageCode: 'en' });
    assert.equal(localizedEn, 'Moved 10 log(s) to trash (recoverable).');

    const resolvedEn = resolveBackendMessage('لاگ به عنوان برطرف‌شده علامت‌گذاری شد.', { languageCode: 'en' });
    assert.equal(resolvedEn, 'Diagnostic log marked as resolved.');

    assert.equal(
      localizeAuditText("ویرایش سرویس #3 'API_Calendar'", { languageCode: 'en' }),
      "Updated service #3 'API_Calendar'"
    );
    assert.equal(
      localizeAuditText('راه‌اندازی مجدد سرویس APIGateway به درخواست کاربر', { languageCode: 'en' }),
      'Restarted APIGateway service by user request'
    );
    assert.equal(
      localizeAuditText('Full Ocelot reload (24 active routes)', { languageCode: 'fa' }),
      'بازخوانی کامل Ocelot (24 مسیر فعال)'
    );
  });

  it('fetches countries, timezones, phone codes, and languages with countries from API_Language', async () => {
    assert.equal(resolveLanguageApiBaseUrl('', 'http://localhost:8095/', 'language'), 'http://localhost:8095/language');
    assert.match(getTimeZoneUtcOffsetLabel('Asia/Tehran'), /^UTC/);

    const calls = [];
    const mockFetch = async (url) => {
      calls.push(String(url));
      return { ok: true, json: async () => [{ countryNameId: 103, countryCode: 'IR', phoneCode: '+98', timeZoneId: 'Asia/Tehran' }] };
    };

    const countries = await fetchCountries('http://localhost:8104', { languageCode: 'fa', fetcher: mockFetch });
    const tzs = await fetchCountryTimeZones('http://localhost:8104', { languageCode: 'fa', countryCode: 'IR', fetcher: mockFetch });
    const phones = await fetchCountryPhoneCodes('http://localhost:8104', { languageCode: 'fa', fetcher: mockFetch });
    const langs = await fetchLanguagesWithCountries('http://localhost:8104', { languageCode: 'fa', fetcher: mockFetch });

    assert.equal(countries.length, 1);
    assert.equal(tzs[0].timeZoneId, 'Asia/Tehran');
    assert.equal(phones[0].phoneCode, '+98');
    assert.equal(langs.length, 1);
    assert.ok(calls[0].includes('api/Countries/GetAll'));
    assert.ok(calls[1].includes('api/Countries/GetTimeZones'));
    assert.ok(calls[2].includes('api/Countries/GetPhoneCodes'));
    assert.ok(calls[3].includes('api/LanguagesCode/GetWithCountries'));
  });
});

describe('CommonControls: SmartTextBox Sanitization & Displayed-Rows Excel Export', () => {
  it('enforces Numeric, CharacterOnly, Money, Float, Percent, and Date on paste/input', () => {
    assert.equal(sanitizeSmartInput('abc۱۲۳def45!', 'Numeric'), '12345');
    assert.equal(sanitizeSmartInput('hello world', 'Numeric'), '');
    assert.equal(sanitizeSmartInput('علی ۱۲۳ رضایی 45', 'CharacterOnly'), 'علی  رضایی ');
    assert.equal(sanitizeSmartInput('1250000abc', 'Money'), '1,250,000');
    assert.equal(getSmartUnformattedValue('1,250,000', 'Money'), '1250000');
    assert.equal(sanitizeSmartInput('12.34.56abc', 'Float'), '12.3456');
    assert.equal(sanitizeSmartInput('99.5abc', 'Percent', { max: 100 }), '99.5');
    assert.equal(sanitizeSmartInput('14030101xyz', 'Date'), '1403/01/01');

    // IPv4 / IPv6 / IP / CIDR sanitization and validation
    assert.equal(sanitizeSmartInput('۱۹۲.۱۶۸..۱.۱۰xyz', 'IPv4'), '192.168.1.10');
    assert.equal(sanitizeSmartInput('192.168.1.0/24abc', 'IPv4', { allowCidr: true }), '192.168.1.0/24');
    assert.equal(sanitizeSmartInput('2a00:8c40:::f0fe::1 zz', 'IPv6'), '2a00:8c40::f0fe::1');
    assert.equal(sanitizeSmartInput('2001:db8::/32!', 'IP', { allowCidr: true }), '2001:db8::/32');

    assert.equal(isValidIpV4('192.168.1.1'), true);
    assert.equal(isValidIpV4('999.168.1.1'), false);
    assert.equal(isValidIpV4('192.168.1.0/24', true), true);
    assert.equal(isValidIpV4('192.168.1.0/33', true), false);
    assert.equal(isValidIpV6('2a00:8c40:f0fe:c4b6::3ace:c4b6'), true);
    assert.equal(isValidIpV6('::ffff:192.168.1.1'), true);
    assert.equal(isValidIpV6('2001:db8::/32', true), true);
    assert.equal(isValidIpV6('2001:db8:::/32', true), false);
    assert.equal(isValidIpAddress('8.8.8.8', 'IP'), true);
    assert.equal(isValidIpAddress('2001:4860:4860::8888', 'IP'), true);
    assert.equal(isValidIpAddress('not-an-ip', 'IP'), false);
  });

  it('builds valid SpreadsheetML Excel XML containing only visible columns and displayed rows', () => {
    const xml = buildExcelXml({
      rows: [
        { id: 1, name: 'سیدعلیرضا', secret: 'hidden' },
        { id: 2, name: 'یاسمن', secret: 'hidden' },
      ],
      columns: [
        { key: 'id', header: 'شناسه' },
        { key: 'name', header: 'نام' },
        { key: 'secret', header: 'عملیات', exportable: false },
      ],
      sheetName: 'Citizens',
      isRtl: true,
    });
    assert.ok(xml.includes('ss:RightToLeft="1"'));
    assert.ok(xml.includes('سیدعلیرضا'));
    assert.ok(xml.includes('یاسمن'));
    assert.ok(!xml.includes('عملیات'));
    assert.ok(!xml.includes('hidden'));
  });
});
