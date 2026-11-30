import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Calculator,
  SUPPORTED_LANGUAGES,
  findLanguage,
  getLanguageDirection,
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
  getLocalizedYear,
  getPersianOccasion,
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
  isValidHierarchyPath,
  getDocumentNumberPrefix,
  computeSha256Hex,
  isWeakPassword,
  cleanForSql,
} from '../dist/index.mjs';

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

    const prefix = getDocumentNumberPrefix(2, new Date('2026-11-30T12:00:00Z'), 'shahanshahi');
    assert.equal(prefix, '258509');

    const h = await computeSha256Hex('123456');
    assert.equal(h.length, 64);
    assert.equal(await isWeakPassword('123456'), true);
  });
});
