import { cleanString } from '../converters/stringExtensions';
import { normalizeLanguageCode } from '../languages/validateLanguage';

export interface RandomPoetryVerseItem {
  verseId: number;
  workId: number;
  verseOrder: number;
  coupletNo: number;
  stanzaNo: number;
  verseRole: number;
  hemistich1Fa: string;
  hemistich2Fa?: string | null;
  hemistich3Fa?: string | null;
  hemistich4Fa?: string | null;
  explanationFa?: string | null;
  hemistich1Localized?: string | null;
  hemistich2Localized?: string | null;
  hemistich3Localized?: string | null;
  hemistich4Localized?: string | null;
  explanationLocalized?: string | null;
  isFeatured: boolean;
}

export interface RandomPersianPoetryItem {
  workId: number;
  workCode?: string | null;
  poetId: number;
  poetSlug: string;
  poetNameFa: string;
  poetPenNameFa?: string | null;
  poetEraFa?: string | null;
  poetNameLocalized?: string | null;
  poetPenNameLocalized?: string | null;
  poetEraLocalized?: string | null;
  primaryImageStreamId?: string | null;
  primaryImageUrl?: string | null;
  collectionId?: number | null;
  collectionTitleFa?: string | null;
  collectionTitleLocalized?: string | null;
  literaryFormId: number;
  formCode: string;
  formNameFa: string;
  formNameLocalized?: string | null;
  workKind: number;
  titleFa: string;
  meterFa?: string | null;
  previewFa?: string | null;
  sourceReferenceFa?: string | null;
  titleLocalized?: string | null;
  previewLocalized?: string | null;
  meterLocalized?: string | null;
  sourceReferenceLocalized?: string | null;
  summaryLocalized?: string | null;
  showTranslation: boolean;
  languageCode: string;
  verses: RandomPoetryVerseItem[];
  randomIdSource?: string | null;
  dataSource?: string | null;
}

export interface PoetProfileSummary {
  poetId: number;
  poetSlug: string;
  fullNameFa: string;
  penNameFa?: string | null;
  eraFa?: string | null;
  birthYearLabel?: string | null;
  deathYearLabel?: string | null;
  birthPlaceFa?: string | null;
  tombPlaceFa?: string | null;
  biographyFa?: string | null;
  fullNameLocalized?: string | null;
  penNameLocalized?: string | null;
  eraLocalized?: string | null;
  birthPlaceLocalized?: string | null;
  tombPlaceLocalized?: string | null;
  biographyLocalized?: string | null;
  showTranslation: boolean;
  images: Array<{
    poetImageId: number;
    fileTableStreamId: string;
    imageUrl: string;
    isPrimary: boolean;
  }>;
  works: Array<{
    workId: number;
    titleFa: string;
    titleLocalized?: string | null;
    formNameFa: string;
    formNameLocalized?: string | null;
    verseCount: number;
  }>;
}

export interface PoetryFetchOptions {
  apiBaseUrl: string;
  languageCode?: string;
  countryCode?: string;
  workKind?: number | null;
  literaryFormId?: number | null;
  poetId?: number | null;
  signal?: AbortSignal;
}

function trimBase(url: string): string {
  return String(url || '').trim().replace(/\/+$/, '');
}

export function resolvePoetImageUrl(apiBaseUrl: string, relativeOrStreamUrl?: string | null): string | null {
  if (!relativeOrStreamUrl) return null;
  if (/^https?:\/\//i.test(relativeOrStreamUrl)) return relativeOrStreamUrl;
  const base = trimBase(apiBaseUrl);
  const rel = relativeOrStreamUrl.startsWith('/') ? relativeOrStreamUrl : `/${relativeOrStreamUrl}`;
  return `${base}${rel}`;
}

export async function fetchRandomPersianPoetry(
  options: PoetryFetchOptions
): Promise<RandomPersianPoetryItem | null> {
  const base = trimBase(options.apiBaseUrl);
  if (!base) return null;

  const lang = normalizeLanguageCode(options.languageCode || 'fa', 'fa');
  const country = cleanString(options.countryCode || (lang === 'fa' ? 'IR' : 'US'), 'en').toUpperCase();

  const params = new URLSearchParams();
  params.set('languageCode', lang);
  params.set('countryCode', country);
  if (options.workKind) params.set('workKind', String(options.workKind));
  if (options.literaryFormId) params.set('literaryFormId', String(options.literaryFormId));
  if (options.poetId) params.set('poetId', String(options.poetId));

  const res = await fetch(`${base}/api/v1/Poetry/GetRandom?${params.toString()}`, {
    method: 'GET',
    signal: options.signal,
  });
  if (!res.ok) return null;
  return (await res.json()) as RandomPersianPoetryItem;
}

export async function fetchPoetryWorkFullById(
  apiBaseUrl: string,
  workId: number,
  languageCode = 'fa',
  countryCode?: string,
  signal?: AbortSignal
): Promise<RandomPersianPoetryItem | null> {
  const base = trimBase(apiBaseUrl);
  if (!base || !workId) return null;

  const lang = normalizeLanguageCode(languageCode, 'fa');
  const country = cleanString(countryCode || (lang === 'fa' ? 'IR' : 'US'), 'en').toUpperCase();
  const res = await fetch(
    `${base}/api/v1/Poetry/GetFullById?workId=${workId}&languageCode=${encodeURIComponent(lang)}&countryCode=${encodeURIComponent(country)}`,
    { method: 'GET', signal }
  );
  if (!res.ok) return null;
  return (await res.json()) as RandomPersianPoetryItem;
}

export async function fetchPoetProfileById(
  apiBaseUrl: string,
  poetId: number,
  languageCode = 'fa',
  countryCode?: string,
  signal?: AbortSignal
): Promise<PoetProfileSummary | null> {
  const base = trimBase(apiBaseUrl);
  if (!base || !poetId) return null;

  const lang = normalizeLanguageCode(languageCode, 'fa');
  const country = cleanString(countryCode || (lang === 'fa' ? 'IR' : 'US'), 'en').toUpperCase();
  const res = await fetch(
    `${base}/api/v1/Poets/GetProfileById?poetId=${poetId}&languageCode=${encodeURIComponent(lang)}&countryCode=${encodeURIComponent(country)}`,
    { method: 'GET', signal }
  );
  if (!res.ok) return null;
  return (await res.json()) as PoetProfileSummary;
}
