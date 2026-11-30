import { toEnglishDigits } from '../converters/stringExtensions';

export const IRAN_COUNTRY_CODE = '364';
export const LEGACY_EXTENSION = '00000';

function getSecureRandomInt(maxExclusive: number): number {
  const gCrypto = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (gCrypto && typeof gCrypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    const limit = 0x100000000 - (0x100000000 % maxExclusive);
    let val: number;
    do {
      gCrypto.getRandomValues(arr);
      val = arr[0];
    } while (val >= limit);
    return val % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function randomDigits(length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String(getSecureRandomInt(10));
  }
  return out;
}

function roundDigits(length: number): string {
  const a = getSecureRandomInt(10);
  const b = (a + 1 + getSecureRandomInt(9)) % 10;
  const c = getSecureRandomInt(10);
  const patterns: Array<(i: number) => number> = [
    () => a,
    (i) => (i % 2 === 0 ? a : b),
    (i) => (i % 3 === 0 ? a : i % 3 === 1 ? b : c),
    (i) => (i < Math.floor(length / 2) ? a : b),
    (i) => (a + i) % 10,
    (i) => (a - i + 100) % 10,
    (i) => (i < Math.floor((length + 1) / 2) ? (a + i) % 10 : (a + (length - 1 - i)) % 10),
    (i) => (i === 0 ? a : 0),
    (i) => (Math.floor(i / 2) % 2 === 0 ? a : b),
  ];
  const pattern = patterns[getSecureRandomInt(patterns.length)];
  let out = '';
  for (let i = 0; i < length; i++) out += String(pattern(i));
  return out;
}

function normalizeInput(value: string | null | undefined): string {
  if (!value) return '';
  return toEnglishDigits(value).replace(/[\s\-\u200C]+/g, '');
}

function isAsciiDigits(value: string): boolean {
  return value.length > 0 && /^[0-9]+$/.test(value);
}

function isAllSameDigit(value: string): boolean {
  return value.length > 0 && value.split('').every((ch) => ch === value[0]);
}

function mod11Check(sum: number): number {
  const remainder = sum % 11;
  return remainder < 2 ? remainder : 11 - remainder;
}

function resolveCountry(countryCode?: string): string {
  const country = normalizeInput(countryCode ?? IRAN_COUNTRY_CODE);
  if (country.length !== 3 || !isAsciiDigits(country) || country === '000') {
    throw new Error('کد کشور باید ۳ رقم (001 تا 999) باشد');
  }
  return country;
}

function resolveLocation(locationCode: string | null | undefined, round: boolean): string {
  if (locationCode === null || locationCode === undefined) {
    while (true) {
      const gen = round ? roundDigits(3) : randomDigits(3);
      if (gen !== '000') return gen;
    }
  }
  const loc = normalizeInput(locationCode);
  if (loc.length !== 3 || !isAsciiDigits(loc) || loc === '000') {
    throw new Error('کد محل صدور باید ۳ رقم (001 تا 999) باشد');
  }
  return loc;
}

function isValid10Core(code: string): boolean {
  if (code.length !== 10 || isAllSameDigit(code)) return false;
  return calculateControlDigit10(code.slice(0, 9)) === Number(code[9]);
}

function isLegacy20Core(code: string): boolean {
  return code.slice(13, 18) === LEGACY_EXTENSION;
}

function isValid20Core(code: string): boolean {
  if (code.length !== 20 || !isAsciiDigits(code) || isAllSameDigit(code)) return false;
  if (code.slice(0, 3) === '000') return false;
  if (calculateControlDigits20(code.slice(0, 18)) !== code.slice(18, 20)) return false;
  if (isLegacy20Core(code) && code.slice(0, 3) === IRAN_COUNTRY_CODE) {
    return isValid10Core(code.slice(3, 13));
  }
  return true;
}

export function calculateControlDigit10(first9Digits: string): number {
  const digits = normalizeInput(first9Digits);
  if (digits.length !== 9 || !isAsciiDigits(digits)) {
    throw new Error('برای محاسبه رقم کنترل دقیقاً ۹ رقم لازم است');
  }
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  return mod11Check(sum);
}

export function calculateControlDigits20(first18Digits: string): string {
  const digits = normalizeInput(first18Digits);
  if (digits.length !== 18 || !isAsciiDigits(digits)) {
    throw new Error('برای محاسبه رقم کنترل دقیقاً ۱۸ رقم لازم است');
  }
  let sum1 = 0;
  for (let i = 0; i < 18; i++) {
    sum1 += Number(digits[i]) * (10 - (i % 9));
  }
  const k1 = mod11Check(sum1);

  let sum2 = 0;
  for (let i = 0; i < 18; i++) {
    sum2 += Number(digits[i]) * ((i % 10) + 1);
  }
  sum2 += k1 * ((18 % 10) + 1);
  const k2 = mod11Check(sum2);

  return `${k1}${k2}`;
}

export function isValidNationalCode(nationalCode: string | null | undefined): boolean {
  const code = normalizeInput(nationalCode);
  if (!isAsciiDigits(code)) return false;
  if (code.length === 10) return isValid10Core(code);
  if (code.length === 20) return isValid20Core(code);
  return false;
}

export function generateRandomNationalCode(locationCode?: string | null): string {
  const location = resolveLocation(locationCode, false);
  while (true) {
    const first9 = location + randomDigits(6);
    const code = first9 + calculateControlDigit10(first9);
    if (!isAllSameDigit(code)) return code;
  }
}

export function generateRoundNationalCode(locationCode?: string | null): string {
  const location = resolveLocation(locationCode, true);
  while (true) {
    const first9 = location + roundDigits(6);
    const code = first9 + calculateControlDigit10(first9);
    if (!isAllSameDigit(code)) return code;
  }
}

export function generateRandomNationalCode20(
  countryCode = IRAN_COUNTRY_CODE,
  locationCode?: string | null
): string {
  const country = resolveCountry(countryCode);
  const location = resolveLocation(locationCode, false);
  while (true) {
    const body = country + location + randomDigits(12);
    if (body.slice(13, 18) === LEGACY_EXTENSION) continue;
    const code = body + calculateControlDigits20(body);
    if (!isAllSameDigit(code)) return code;
  }
}

export function generateRoundNationalCode20(
  countryCode = IRAN_COUNTRY_CODE,
  locationCode?: string | null
): string {
  const country = resolveCountry(countryCode);
  const location = resolveLocation(locationCode, true);
  while (true) {
    const body = country + location + roundDigits(12);
    if (body.slice(13, 18) === LEGACY_EXTENSION) continue;
    const code = body + calculateControlDigits20(body);
    if (!isAllSameDigit(code)) return code;
  }
}

export function convertNationalCodeTo20(
  nationalCode10: string,
  countryCode = IRAN_COUNTRY_CODE
): string {
  const norm = normalizeInput(nationalCode10);
  if (norm.length !== 10 || !isValid10Core(norm)) {
    throw new Error('کد ملی ۱۰ رقمی معتبر نیست');
  }
  const first18 = resolveCountry(countryCode) + norm + LEGACY_EXTENSION;
  return first18 + calculateControlDigits20(first18);
}

export function convertNationalCodeTo10(nationalCode20: string): string | null {
  const code = normalizeInput(nationalCode20);
  if (!isValid20Core(code) || !isLegacy20Core(code)) return null;
  return code.slice(3, 13);
}

export function isConvertedFrom10(nationalCode20: string): boolean {
  const code = normalizeInput(nationalCode20);
  return isValid20Core(code) && isLegacy20Core(code);
}

export function getNationalCodeLocation(nationalCode: string): string | null {
  const code = normalizeInput(nationalCode);
  if (!isValidNationalCode(code)) return null;
  return code.length === 10 ? code.slice(0, 3) : code.slice(3, 6);
}

export function getNationalCodeCountry(nationalCode: string): string | null {
  const code = normalizeInput(nationalCode);
  if (!isValidNationalCode(code)) return null;
  return code.length === 10 ? IRAN_COUNTRY_CODE : code.slice(0, 3);
}

export function formatNationalCode(nationalCode: string): string {
  const code = normalizeInput(nationalCode);
  if (!isAsciiDigits(code)) return nationalCode;
  if (code.length === 10) {
    return `${code.slice(0, 3)}-${code.slice(3, 9)}-${code.slice(9, 10)}`;
  }
  if (code.length === 20) {
    return `${code.slice(0, 3)}-${code.slice(3, 6)}-${code.slice(6, 13)}-${code.slice(13, 18)}-${code.slice(18, 20)}`;
  }
  return nationalCode;
}
