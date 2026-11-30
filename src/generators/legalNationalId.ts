import { toEnglishDigits } from '../converters/stringExtensions';

/**
 * Validate an 11-digit Iranian Legal National ID (شناسه ملی اشخاص حقوقی).
 */
export function isValidLegalNationalID(nationalId: string | null | undefined): boolean {
  if (!nationalId) return false;
  const code = toEnglishDigits(nationalId).replace(/[\s-]+/g, '');
  if (code.length !== 11 || !/^\d{11}$/.test(code)) return false;
  if (/^0+$/.test(code)) return false;

  const tens = Number(code[9]);
  const controlDigit = Number(code[10]);
  const coefficient = tens + 2;
  const weights = [29, 27, 23, 19, 17, 29, 27, 23, 19, 17];

  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += (Number(code[i]) + coefficient) * weights[i];
  }

  let remainder = sum % 11;
  if (remainder === 10) remainder = 0;

  return remainder === controlDigit;
}
