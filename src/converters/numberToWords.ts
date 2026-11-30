import { toEnglishDigits } from './stringExtensions';

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = ['', 'یکصد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'بیلیون', 'بیلیارد', 'تریلیون', 'تریلیارد', 'کادریلیون'];

function threeDigitsToWords(n: number): string {
  if (n === 0) return '';
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h > 0) parts.push(HUNDREDS[h]);
  if (rem >= 10 && rem <= 19) {
    parts.push(TEENS[rem - 10]);
  } else {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    if (t > 0) parts.push(TENS[t]);
    if (o > 0) parts.push(ONES[o]);
  }
  return parts.join(' و ');
}

/**
 * Convert an integer (number, bigint, or numeric string with Persian/Arabic/English digits) to Persian words.
 */
export function numberToPersianWords(input: number | bigint | string): string {
  const normalized = toEnglishDigits(String(input ?? '')).replace(/,/g, '').trim();
  if (!normalized) return 'لطفا عدد مورد نظر را وارد کنید !';
  if (!/^-?\d+$/.test(normalized)) return 'لطفا فقط عدد وارد کنید !';

  const isNegative = normalized.startsWith('-');
  const digits = isNegative ? normalized.slice(1) : normalized;
  const cleaned = digits.replace(/^0+/, '');
  if (!cleaned) return 'صفر';

  const chunks: number[] = [];
  for (let i = cleaned.length; i > 0; i -= 3) {
    const start = Math.max(0, i - 3);
    chunks.push(Number(cleaned.slice(start, i)));
  }

  const words: string[] = [];
  for (let i = chunks.length - 1; i >= 0; i--) {
    const chunk = chunks[i];
    if (chunk === 0) continue;
    const chunkWords = threeDigitsToWords(chunk);
    const scale = SCALES[i] ?? '';
    words.push(scale ? `${chunkWords} ${scale}` : chunkWords);
  }

  const result = words.join(' و ');
  return isNegative ? `منفی ${result}` : result;
}

/**
 * Format a numeric value or string with thousands comma separators.
 */
export function formatNumberWithCommas(input: number | bigint | string): string {
  const normalized = toEnglishDigits(String(input ?? '')).replace(/,/g, '').trim();
  if (!normalized) return '';
  const match = normalized.match(/^(-?)(\d+)(\.\d+)?$/);
  if (!match) return String(input);
  const [, sign, intPart, decPart = ''] = match;
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${grouped}${decPart}`;
}
