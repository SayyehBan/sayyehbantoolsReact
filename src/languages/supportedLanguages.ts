export interface LanguageInfo {
  id: number;
  code: string;
  regionCode: string;
  nativeName: string;
  persianName?: string;
  isRtl: boolean;
  textDirection: 'rtl' | 'ltr';
  nativeDigitZero: string | null;
  hasNativeDigits: boolean;
  defaultDigit: string;
  cultureCandidates: string[];
  charReplacements: Record<string, string>;
  preserveJoiners: boolean;
  defaultTimeZone: string;
  defaultCalendar?: string;
}

const ARABIC_INDIC = '٠';
const EXTENDED_ARABIC_INDIC = '۰';
const DEVANAGARI = '०';
const BENGALI = '০';
const GURMUKHI = '੦';
const GUJARATI = '૦';
const ORIYA = '୦';
const TAMIL = '௦';
const TELUGU = '౦';
const KANNADA = '೦';
const MALAYALAM = '൦';
const THAI = '๐';
const LAO = '໐';
const TIBETAN = '༠';
const MYANMAR = '၀';
const KHMER = '០';

const PERSIAN_CHARS: Record<string, string> = {
  '\uFB8E': 'ک',
  '\uFB8F': 'ک',
  '\uFB90': 'ک',
  '\uFB91': 'ک',
  '\u0643': 'ک',
  '\u064A': 'ی',
  '\u0649': 'ی',
  '\u06BE': 'ه',
};

const ARABIC_CHARS: Record<string, string> = {
  '\u06CC': 'ي',
  '\u06A9': 'ك',
};

const URDU_CHARS: Record<string, string> = {
  '\u0643': 'ک',
  '\u064A': 'ی',
  '\u0649': 'ی',
};

const PASHTO_CHARS: Record<string, string> = {
  '\u0643': 'ک',
};

const SINDHI_CHARS: Record<string, string> = {
  '\u0643': 'ڪ',
  '\u06CC': 'ي',
};

const NO_CHARS: Record<string, string> = {};

function L(
  id: number,
  code: string,
  regionCode: string,
  nativeName: string,
  isRtl: boolean,
  defaultTimeZone: string,
  digitZero: string | null = null,
  charReplacements: Record<string, string> = NO_CHARS,
  extraCultures: string[] = [],
  defaultCalendar?: string
): LanguageInfo {
  const cultureCandidates = Array.from(
    new Set([regionCode, ...extraCultures, code])
  );
  const preserveJoiners =
    (digitZero !== null &&
      digitZero !== ARABIC_INDIC &&
      digitZero !== EXTENDED_ARABIC_INDIC) ||
    code === 'si';

  return {
    id,
    code,
    regionCode,
    nativeName,
    isRtl,
    textDirection: isRtl ? 'rtl' : 'ltr',
    nativeDigitZero: digitZero,
    hasNativeDigits: digitZero !== null,
    defaultDigit: digitZero ?? '0',
    cultureCandidates,
    charReplacements,
    preserveJoiners,
    defaultTimeZone,
    defaultCalendar,
  };
}

export const SUPPORTED_LANGUAGES: readonly LanguageInfo[] = [
  L(1, 'fa', 'fa-IR', 'پارسی', true, 'Asia/Tehran', EXTENDED_ARABIC_INDIC, PERSIAN_CHARS, [], 'shahanshahi'),
  L(2, 'en', 'en-US', 'English', false, 'America/New_York'),
  L(3, 'ar', 'ar-SA', 'العربية', true, 'Asia/Riyadh', ARABIC_INDIC, ARABIC_CHARS, [], 'islamic-umalqura'),
  L(4, 'zh', 'zh-CN', '中文', false, 'Asia/Shanghai'),
  L(5, 'es', 'es-ES', 'Español', false, 'Europe/Madrid'),
  L(6, 'hi', 'hi-IN', 'हिन्दी', false, 'Asia/Kolkata', DEVANAGARI),
  L(7, 'bn', 'bn-BD', 'বাংলা', false, 'Asia/Dhaka', BENGALI),
  L(8, 'pt', 'pt-PT', 'Português', false, 'Europe/Lisbon'),
  L(9, 'ru', 'ru-RU', 'Русский', false, 'Europe/Moscow'),
  L(10, 'ja', 'ja-JP', '日本語', false, 'Asia/Tokyo'),
  L(11, 'pa', 'pa-IN', 'ਪੰਜਾਬੀ', false, 'Asia/Kolkata', GURMUKHI, NO_CHARS, ['pa-Guru-IN']),
  L(12, 'de', 'de-DE', 'Deutsch', false, 'Europe/Berlin'),
  L(13, 'jv', 'jv-ID', 'Basa Jawa', false, 'Asia/Jakarta', null, NO_CHARS, ['jv-Latn-ID', 'jv-Latn']),
  L(14, 'ko', 'ko-KR', '한국어', false, 'Asia/Seoul'),
  L(15, 'fr', 'fr-FR', 'Français', false, 'Europe/Paris'),
  L(16, 'te', 'te-IN', 'తెలుగు', false, 'Asia/Kolkata', TELUGU),
  L(17, 'vi', 'vi-VN', 'Tiếng Việt', false, 'Asia/Ho_Chi_Minh'),
  L(18, 'mr', 'mr-IN', 'मराठी', false, 'Asia/Kolkata', DEVANAGARI),
  L(19, 'ta', 'ta-IN', 'தமிழ்', false, 'Asia/Kolkata', TAMIL),
  L(20, 'ur', 'ur-PK', 'اردو', true, 'Asia/Karachi', EXTENDED_ARABIC_INDIC, URDU_CHARS),
  L(21, 'tr', 'tr-TR', 'Türkçe', false, 'Europe/Istanbul'),
  L(22, 'it', 'it-IT', 'Italiano', false, 'Europe/Rome'),
  L(23, 'th', 'th-TH', 'ไทย', false, 'Asia/Bangkok', THAI, NO_CHARS, [], 'buddhist'),
  L(24, 'gu', 'gu-IN', 'ગુજરાતી', false, 'Asia/Kolkata', GUJARATI),
  L(25, 'uk', 'uk-UA', 'Українська', false, 'Europe/Kyiv'),
  L(26, 'pl', 'pl-PL', 'Polski', false, 'Europe/Warsaw'),
  L(27, 'ml', 'ml-IN', 'മലയാളം', false, 'Asia/Kolkata', MALAYALAM),
  L(28, 'kn', 'kn-IN', 'ಕನ್ನಡ', false, 'Asia/Kolkata', KANNADA),
  L(29, 'or', 'or-IN', 'ଓଡ଼ିଆ', false, 'Asia/Kolkata', ORIYA),
  L(30, 'my', 'my-MM', 'မြန်မာဘာသာ', false, 'Asia/Yangon', MYANMAR),
  L(31, 'sw', 'sw-TZ', 'Kiswahili', false, 'Africa/Dar_es_Salaam', null, NO_CHARS, ['sw-KE']),
  L(32, 'am', 'am-ET', 'አማርኛ', false, 'Africa/Addis_Ababa', null, NO_CHARS, [], 'ethiopic'),
  L(33, 'yo', 'yo-NG', 'Yorùbá', false, 'Africa/Lagos'),
  L(34, 'uz', 'uz-UZ', 'Oʻzbek', false, 'Asia/Tashkent', null, NO_CHARS, ['uz-Latn-UZ']),
  L(35, 'az', 'az-AZ', 'Azərbaycan', false, 'Asia/Baku', null, NO_CHARS, ['az-Latn-AZ']),
  L(36, 'ha', 'ha-NG', 'Hausa', false, 'Africa/Lagos', null, NO_CHARS, ['ha-Latn-NG']),
  L(37, 'ig', 'ig-NG', 'Igbo', false, 'Africa/Lagos'),
  L(38, 'nl', 'nl-NL', 'Nederlands', false, 'Europe/Amsterdam'),
  L(39, 'sv', 'sv-SE', 'Svenska', false, 'Europe/Stockholm'),
  L(40, 'cs', 'cs-CZ', 'Čeština', false, 'Europe/Prague'),
  L(41, 'ro', 'ro-RO', 'Română', false, 'Europe/Bucharest'),
  L(42, 'hu', 'hu-HU', 'Magyar', false, 'Europe/Budapest'),
  L(43, 'el', 'el-GR', 'Ελληνικά', false, 'Europe/Athens'),
  L(44, 'he', 'he-IL', 'עברית', true, 'Asia/Jerusalem', null, NO_CHARS, [], 'hebrew'),
  L(45, 'da', 'da-DK', 'Dansk', false, 'Europe/Copenhagen'),
  L(46, 'fi', 'fi-FI', 'Suomi', false, 'Europe/Helsinki'),
  L(47, 'sk', 'sk-SK', 'Slovenčina', false, 'Europe/Bratislava'),
  L(48, 'no', 'no-NO', 'Norsk', false, 'Europe/Oslo', null, NO_CHARS, ['nb-NO']),
  L(49, 'bg', 'bg-BG', 'Български', false, 'Europe/Sofia'),
  L(50, 'sr', 'sr-RS', 'Српски', false, 'Europe/Belgrade', null, NO_CHARS, ['sr-Cyrl-RS']),
  L(51, 'hr', 'hr-HR', 'Hrvatski', false, 'Europe/Zagreb'),
  L(52, 'lt', 'lt-LT', 'Lietuvių', false, 'Europe/Vilnius'),
  L(53, 'lv', 'lv-LV', 'Latviešu', false, 'Europe/Riga'),
  L(54, 'et', 'et-EE', 'Eesti', false, 'Europe/Tallinn'),
  L(55, 'sl', 'sl-SI', 'Slovenščina', false, 'Europe/Ljubljana'),
  L(56, 'mk', 'mk-MK', 'Македонски', false, 'Europe/Skopje'),
  L(57, 'bs', 'bs-BA', 'Bosanski', false, 'Europe/Sarajevo', null, NO_CHARS, ['bs-Latn-BA']),
  L(58, 'sq', 'sq-AL', 'Shqip', false, 'Europe/Tirane'),
  L(59, 'ka', 'ka-GE', 'ქართული', false, 'Asia/Tbilisi'),
  L(60, 'hy', 'hy-AM', 'Հայերեն', false, 'Asia/Yerevan'),
  L(61, 'mn', 'mn-MN', 'Монгол', false, 'Asia/Ulaanbaatar'),
  L(62, 'km', 'km-KH', 'ខ្មែរ', false, 'Asia/Phnom_Penh', KHMER),
  L(63, 'lo', 'lo-LA', 'ລາວ', false, 'Asia/Vientiane', LAO),
  L(64, 'si', 'si-LK', 'සිංහල', false, 'Asia/Colombo'),
  L(65, 'ne', 'ne-NP', 'नेपाली', false, 'Asia/Kathmandu', DEVANAGARI),
  L(66, 'ps', 'ps-AF', 'پښتو', true, 'Asia/Kabul', EXTENDED_ARABIC_INDIC, PASHTO_CHARS, [], 'persian'),
  L(67, 'sd', 'sd-PK', 'سنڌي', true, 'Asia/Karachi', ARABIC_INDIC, SINDHI_CHARS, ['sd-Arab-PK']),
  L(68, 'ku', 'ku-IQ', 'Kurdî', true, 'Asia/Baghdad', null, NO_CHARS, ['ku-Arab-IQ']),
  L(69, 'tg', 'tg-TJ', 'Тоҷикӣ', false, 'Asia/Dushanbe', null, NO_CHARS, ['tg-Cyrl-TJ']),
  L(70, 'ky', 'ky-KG', 'Кыргызча', false, 'Asia/Bishkek'),
  L(71, 'tk', 'tk-TM', 'Türkmençe', false, 'Asia/Ashgabat'),
  L(72, 'kk', 'kk-KZ', 'Қазақша', false, 'Asia/Almaty'),
  L(73, 'mt', 'mt-MT', 'Malti', false, 'Europe/Malta'),
  L(74, 'is', 'is-IS', 'Íslenska', false, 'Atlantic/Reykjavik'),
  L(75, 'ga', 'ga-IE', 'Gaeilge', false, 'Europe/Dublin'),
  L(76, 'cy', 'cy-GB', 'Cymraeg', false, 'Europe/London'),
  L(77, 'eu', 'eu-ES', 'Euskara', false, 'Europe/Madrid'),
  L(78, 'gl', 'gl-ES', 'Galego', false, 'Europe/Madrid'),
  L(79, 'ca', 'ca-ES', 'Català', false, 'Europe/Madrid'),
  L(80, 'lb', 'lb-LU', 'Lëtzebuergesch', false, 'Europe/Luxembourg'),
  L(81, 'sm', 'sm-WS', 'Gagana Samoa', false, 'Pacific/Apia'),
  L(82, 'to', 'to-TO', 'Lea Faka-Tonga', false, 'Pacific/Tongatapu'),
  L(83, 'fj', 'fj-FJ', 'Na Vosa Vakaviti', false, 'Pacific/Fiji'),
  L(84, 'mg', 'mg-MG', 'Malagasy', false, 'Indian/Antananarivo'),
  L(85, 'af', 'af-ZA', 'Afrikaans', false, 'Africa/Johannesburg'),
  L(86, 'zu', 'zu-ZA', 'isiZulu', false, 'Africa/Johannesburg'),
  L(87, 'xh', 'xh-ZA', 'isiXhosa', false, 'Africa/Johannesburg'),
  L(88, 'st', 'st-LS', 'Sesotho', false, 'Africa/Maseru', null, NO_CHARS, ['st-ZA']),
  L(89, 'tn', 'tn-BW', 'Setswana', false, 'Africa/Gaborone', null, NO_CHARS, ['tn-ZA']),
  L(90, 'ts', 'ts-ZA', 'Xitsonga', false, 'Africa/Johannesburg'),
  L(91, 've', 've-ZA', 'Tshivenḓa', false, 'Africa/Johannesburg'),
  L(92, 'sn', 'sn-ZW', 'chiShona', false, 'Africa/Harare', null, NO_CHARS, ['sn-Latn-ZW']),
  L(93, 'dz', 'dz-BT', 'ཇོང་ཁ', false, 'Asia/Thimphu', TIBETAN),
  L(94, 'bo', 'bo-CN', 'བོད་སྐད', false, 'Asia/Shanghai', TIBETAN),
  L(95, 'kl', 'kl-GL', 'Kalaallisut', false, 'America/Nuuk'),
  L(96, 'ff', 'ff-NG', 'Fulfulde', false, 'Africa/Lagos', null, NO_CHARS, ['ff-Latn-NG', 'ff-Latn-SN']),
  L(97, 'ti', 'ti-ET', 'ትግርኛ', false, 'Africa/Addis_Ababa'),
  L(98, 'so', 'so-SO', 'Soomaali', false, 'Africa/Mogadishu'),
  L(99, 'wo', 'wo-SN', 'Wolof', false, 'Africa/Dakar'),
];

const BY_CODE = new Map<string, LanguageInfo>(
  SUPPORTED_LANGUAGES.map((l) => [l.code.toLowerCase(), l])
);

const BY_ID = new Map<number, LanguageInfo>(
  SUPPORTED_LANGUAGES.map((l) => [l.id, l])
);

/**
 * Find language metadata by 2-letter code, region code (e.g. "fa-IR"), or numeric ID.
 */
export function findLanguage(languageCodeOrId: string | number | null | undefined): LanguageInfo | null {
  if (languageCodeOrId === null || languageCodeOrId === undefined) return null;
  if (typeof languageCodeOrId === 'number') {
    return BY_ID.get(languageCodeOrId) ?? null;
  }
  const trimmed = String(languageCodeOrId).trim();
  if (!trimmed) return null;
  const sep = trimmed.search(/[-_]/);
  const code = (sep > 0 ? trimmed.slice(0, sep) : trimmed).toLowerCase();
  return BY_CODE.get(code) ?? null;
}

export function isSupportedLanguage(languageCode: string | null | undefined): boolean {
  return findLanguage(languageCode) !== null;
}

export function getLanguageDirection(languageCode: string | null | undefined): 'rtl' | 'ltr' {
  return findLanguage(languageCode)?.textDirection ?? 'ltr';
}

export interface FallbackLanguageRecord {
  languageID: number;
  languageCode: string;
  languageCodeRegion: string;
  localizedLanguageNames: string;
  languageName: string;
  textDirection: 'rtl' | 'ltr';
}

export const SUPPORTED_LANGUAGES_FALLBACK: readonly FallbackLanguageRecord[] =
  SUPPORTED_LANGUAGES.map((l) => ({
    languageID: l.id,
    languageCode: l.code,
    languageCodeRegion: l.regionCode,
    localizedLanguageNames: l.nativeName,
    languageName: l.nativeName,
    textDirection: l.textDirection,
  }));
