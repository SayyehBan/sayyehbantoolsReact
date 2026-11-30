import { getShahanshahiDateParts } from '../dateTime/shahanshahi';

export const DOCUMENT_NUMBER_FORMATS = {
  YEAR: 1,
  YEAR_MONTH: 2,
  YEAR_MONTH_DAY: 3,
} as const;

export type DocumentNumberFormat = 1 | 2 | 3;

export function getDocumentNumberPrefix(
  format: DocumentNumberFormat = DOCUMENT_NUMBER_FORMATS.YEAR_MONTH,
  date: Date = new Date(),
  calendar: 'shahanshahi' | 'shamsi' = 'shahanshahi'
): string {
  const parts = getShahanshahiDateParts(date, 'Asia/Tehran');
  const y = String(calendar === 'shahanshahi' ? parts.year : parts.shamsiYear).padStart(4, '0');
  const m = String(parts.month).padStart(2, '0');
  const d = String(parts.day).padStart(2, '0');

  switch (format) {
    case DOCUMENT_NUMBER_FORMATS.YEAR:
      return y;
    case DOCUMENT_NUMBER_FORMATS.YEAR_MONTH_DAY:
      return `${y}${m}${d}`;
    case DOCUMENT_NUMBER_FORMATS.YEAR_MONTH:
    default:
      return `${y}${m}`;
  }
}

export function getDocumentNumberSample(
  format: DocumentNumberFormat = DOCUMENT_NUMBER_FORMATS.YEAR_MONTH,
  calendar: 'shahanshahi' | 'shamsi' = 'shahanshahi'
): string {
  return `${getDocumentNumberPrefix(format, new Date(), calendar)}0001`;
}

export function getDocumentNumberTitle(format: DocumentNumberFormat): string {
  switch (format) {
    case DOCUMENT_NUMBER_FORMATS.YEAR:
      return 'سال + شمارنده';
    case DOCUMENT_NUMBER_FORMATS.YEAR_MONTH_DAY:
      return 'سال، ماه و روز + شمارنده';
    default:
      return 'سال و ماه + شمارنده';
  }
}
