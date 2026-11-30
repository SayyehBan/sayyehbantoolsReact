import { toEnglishDigits } from '../converters/stringExtensions';

const WEIGHTS = [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];

/**
 * Validate a 13-digit SayyehBan code (ported from SayyehBan.cs).
 */
export function isValidSayyehBanCode(code: string | null | undefined): boolean {
  if (!code) return false;
  const clean = toEnglishDigits(code).trim();
  if (clean.length !== 13 || !/^\d{13}$/.test(clean)) return false;
  if (clean.split('').every((ch) => ch === clean[0])) return false;

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(clean[i]) * WEIGHTS[i];
  }
  const check = Number(clean[12]);
  const c = sum % 14;
  return (c < 2 && check === c) || (c >= 2 && 14 - c === check);
}

export function generateRandomSayyehBanCode(): string {
  while (true) {
    const digits: number[] = [];
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const d = Math.floor(Math.random() * 10);
      digits.push(d);
      sum += d * WEIGHTS[i];
    }
    const c = sum % 14;
    const controlDigit = c < 2 ? c : 14 - c;
    if (controlDigit > 9) continue;
    const code = digits.join('') + controlDigit;
    if (isValidSayyehBanCode(code)) return code;
  }
}

export function generateRoundSayyehBanCode(): string {
  while (true) {
    const digits: number[] = [0, 0];
    let sum = 0;
    for (let i = 2; i < 12; i++) {
      const d = Math.floor(Math.random() * 5);
      digits.push(d);
      sum += d * WEIGHTS[i];
    }
    const c = sum % 14;
    const controlDigit = c < 2 ? c : 14 - c;
    if (controlDigit > 9) continue;
    const code = digits.join('') + controlDigit;
    if (isValidSayyehBanCode(code)) return code;
  }
}
