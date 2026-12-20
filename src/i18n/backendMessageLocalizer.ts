/**
 * Repairs UTF-8 strings corrupted by Windows-1256 or Latin-1/Windows-1252 decoding
 * (e.g. SQL Server stored procedure literals saved/run without `-f 65001`, or double-encoded HTTP text).
 */

// Unicode -> Windows-1256 byte table for characters outside U+0000..U+007F
const WIN1256_REV_MAP: Record<number, number> = {
  0x20ac: 0x80, 0x067e: 0x81, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87,
  0x02c6: 0x88, 0x2030: 0x89, 0x0679: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c, 0x0686: 0x8d, 0x0698: 0x8e, 0x0688: 0x8f,
  0x06af: 0x90, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
  0x06a9: 0x98, 0x2122: 0x99, 0x0691: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c, 0x200c: 0x9d, 0x200d: 0x9e, 0x06ba: 0x9f,
  0x00a0: 0xa0, 0x060c: 0xa1, 0x00a2: 0xa2, 0x00a3: 0xa3, 0x00a4: 0xa4, 0x00a5: 0xa5, 0x00a6: 0xa6, 0x00a7: 0xa7,
  0x00a8: 0xa8, 0x00a9: 0xa9, 0x06be: 0xaa, 0x00ab: 0xab, 0x00ac: 0xac, 0x00ad: 0xad, 0x00ae: 0xae, 0x00af: 0xaf,
  0x00b0: 0xb0, 0x00b1: 0xb1, 0x00b2: 0xb2, 0x00b3: 0xb3, 0x00b4: 0xb4, 0x00b5: 0xb5, 0x00b6: 0xb6, 0x00b7: 0xb7,
  0x00b8: 0xb8, 0x00b9: 0xb9, 0x061b: 0xba, 0x00bb: 0xbb, 0x00bc: 0xbc, 0x00bd: 0xbd, 0x00be: 0xbe, 0x061f: 0xbf,
  0x06c1: 0xc0, 0x0621: 0xc1, 0x0622: 0xc2, 0x0623: 0xc3, 0x0624: 0xc4, 0x0625: 0xc5, 0x0626: 0xc6, 0x0627: 0xc7,
  0x0628: 0xc8, 0x0629: 0xc9, 0x062a: 0xca, 0x062b: 0xcb, 0x062c: 0xcc, 0x062d: 0xcd, 0x062e: 0xce, 0x062f: 0xcf,
  0x0630: 0xd0, 0x0631: 0xd1, 0x0632: 0xd2, 0x0633: 0xd3, 0x0634: 0xd4, 0x0635: 0xd5, 0x0636: 0xd6, 0x00d7: 0xd7,
  0x0637: 0xd8, 0x0638: 0xd9, 0x0639: 0xda, 0x063a: 0xdb, 0x0640: 0xdc, 0x0641: 0xdd, 0x0642: 0xde, 0x0643: 0xdf,
  0x00e0: 0xe0, 0x0644: 0xe1, 0x00e2: 0xe2, 0x0645: 0xe3, 0x0646: 0xe4, 0x0647: 0xe5, 0x0648: 0xe6, 0x00e7: 0xe7,
  0x00e8: 0xe8, 0x00e9: 0xe9, 0x00ea: 0xea, 0x00eb: 0xeb, 0x0649: 0xec, 0x064a: 0xed, 0x00ee: 0xee, 0x00ef: 0xef,
  0x064b: 0xf0, 0x064c: 0xf1, 0x064d: 0xf2, 0x064e: 0xf3, 0x00f4: 0xf4, 0x064f: 0xf5, 0x0650: 0xf6, 0x00f7: 0xf7,
  0x0651: 0xf8, 0x00f9: 0xf9, 0x0652: 0xfa, 0x00fb: 0xfb, 0x00fc: 0xfc, 0x200e: 0xfd, 0x200f: 0xfe, 0x06d2: 0xff,
};

// Windows-1252 specials 0x80..0x9F
const WIN1252_REV_MAP: Record<number, number> = {
  0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87,
  0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91,
  0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02dc: 0x98,
  0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f,
};

const MOJIBAKE_PATTERN = /(?:ط[\u00A0-\u00FF\u0152-\u02DC\u0621-\u064A\u067E-\u06D2\u2013-\u203A]|ظ[\u00A0-\u00FF\u0152-\u02DC\u0621-\u064A\u067E-\u06D2\u2013-\u203A]|ع[\u00A9\u00AF]|غ[\u0152\u06C1]|ط·آ|Ø[\u0080-\u00FF]|Ù[\u0080-\u00FF]|Û[\u0152]|Ã[\u0080-\u00FF]|Â[\u0080-\u00FF]|â€[\u008C\u009C\u0152])/;

function tryDecodeWithMap(text: string, revMap: Record<number, number>): string | null {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code <= 0x7f) {
      bytes.push(code);
    } else if (revMap[code] !== undefined) {
      bytes.push(revMap[code]);
    } else if (code <= 0xff && revMap === WIN1252_REV_MAP) {
      bytes.push(code);
    } else {
      return null;
    }
  }
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const decoded = decoder.decode(new Uint8Array(bytes));
    return decoded;
  } catch {
    return null;
  }
}

function countMojibakeHits(text: string): number {
  const matches = text.match(new RegExp(MOJIBAKE_PATTERN.source, 'g'));
  return matches ? matches.length : 0;
}

export function fixUtf8Mojibake(input: string): string {
  if (!input || typeof input !== 'string') return input || '';
  let current = input;

  // Attempt up to 2 passes (handles double-encoded UTF-8 -> CP1256 -> UTF-8 -> Latin1/CP1256)
  for (let pass = 0; pass < 2; pass += 1) {
    if (!MOJIBAKE_PATTERN.test(current)) break;
    const beforeHits = countMojibakeHits(current);

    const cand1256 = tryDecodeWithMap(current, WIN1256_REV_MAP);
    const cand1252 = tryDecodeWithMap(current, WIN1252_REV_MAP);

    const best = [cand1256, cand1252]
      .filter((c): c is string => Boolean(c))
      .sort((a, b) => countMojibakeHits(a) - countMojibakeHits(b))[0];

    if (best && countMojibakeHits(best) < beforeHits) {
      current = best;
    } else {
      break;
    }
  }

  return current;
}

export function detectActiveUiLanguage(explicitLang?: string): string {
  if (explicitLang && explicitLang.trim()) return explicitLang.trim().toLowerCase();
  if (typeof document !== 'undefined' && document.documentElement?.lang) {
    return document.documentElement.lang.trim().toLowerCase();
  }
  if (typeof localStorage !== 'undefined') {
    const stored = localStorage.getItem('i18nextLng');
    if (stored) return stored.trim().toLowerCase();
  }
  return 'fa';
}

export interface BackendMessageMappingRule {
  test: (cleanMsg: string) => boolean;
  i18nKey: string;
  enFallback: string | ((cleanMsg: string) => string);
  faFallback?: string | ((cleanMsg: string) => string);
  getVars?: (cleanMsg: string) => Record<string, string | number>;
}

const BACKEND_MESSAGE_RULES: readonly BackendMessageMappingRule[] = [
  {
    test: (m) => m.includes('کدهای تأییدشده') || m.includes('کدهای تاییدشده') || (m.includes('امکان حذف کدهای') && m.includes('تأیید')),
    i18nKey: 'translation_delete_blocked_approved',
    enFallback: 'Cannot delete approved codes; please unlock approval first.',
  },
  {
    test: (m) => m.includes('کم‌اهمیت قابل حذف هستند') || m.includes('موارد پراهمیت محافظت'),
    i18nKey: 'diag_delete_protected_importance',
    enFallback: 'Only low-importance error/warning codes can be deleted; high-importance items are protected.',
  },
  {
    test: (m) => m.includes('در لاگ‌های مانیتورینگ استفاده شده‌اند'),
    i18nKey: 'diag_delete_in_use_logs',
    enFallback: 'Some codes are in use by monitoring logs; clear related low-importance logs first.',
  },
  {
    test: (m) => m.includes('این سرویس تایید شده است') || m.includes('این سرویس تأیید شده است'),
    i18nKey: 'approval_locked_delete_hint',
    enFallback: 'Cannot delete; this service is approved. Please revoke approval first.',
  },
  {
    test: (m) => m.includes('امکان حذف وجود ندارد') && (m.includes('تأیید') || m.includes('تایید') || m.includes('قفل')),
    i18nKey: 'approval_locked_delete_hint',
    enFallback: 'Cannot delete an approved/locked record; please unlock approval first.',
  },
  {
    test: (m) => m.includes('وضعیت تأیید سابقه با موفقیت') || m.includes('وضعیت تایید سابقه با موفقیت'),
    i18nKey: 'sb_audit_approved_ok',
    enFallback: 'Audit approval status recorded successfully (UTC).',
  },
  {
    test: (m) => m.includes('رکورد سابقه یافت نشد'),
    i18nKey: 'sb_audit_not_found',
    enFallback: 'Audit record not found.',
  },
  {
    test: (m) => m.includes('در حال راه‌اندازی مجدد است') || m.includes('ریستارت سرور'),
    i18nKey: 'backend_restart_scheduled',
    enFallback: 'Changes saved; backend service is restarting...',
  },
  {
    test: (m) => m.includes('آدرس CORS با موفقیت ویرایش شد') || m.includes('دامنه CORS با موفقیت ویرایش شد'),
    i18nKey: 'cors_update_success',
    enFallback: 'CORS origin updated successfully.',
  },
  {
    test: (m) => m.includes('آدرس CORS با موفقیت ثبت شد') || m.includes('دامنه CORS با موفقیت ثبت شد'),
    i18nKey: 'cors_insert_success',
    enFallback: 'CORS origin added successfully.',
  },
  {
    test: (m) => m.includes('تنظیمات عمومی با موفقیت ویرایش شد'),
    i18nKey: 'global_save_success',
    enFallback: 'Global configuration updated successfully.',
  },
  {
    test: (m) => m.includes('سرویس با موفقیت ویرایش شد'),
    i18nKey: 'services_update_success',
    enFallback: 'Service updated successfully.',
  },
  {
    test: (m) => m.includes('سرویس با موفقیت ثبت شد'),
    i18nKey: 'services_insert_success',
    enFallback: 'Service created successfully.',
  },
  {
    test: (m) => m.includes('کد خطا/هشدار با موفقیت ویرایش شد'),
    i18nKey: 'codes_save_success',
    enFallback: 'Error/warning code updated successfully.',
  },
  {
    test: (m) => m.includes('کد خطا/هشدار با موفقیت ثبت شد'),
    i18nKey: 'codes_save_success',
    enFallback: 'Error/warning code created successfully.',
  },
  {
    test: (m) => m.includes('کش Redis و Elasticsearch برای تمام سرویس‌ها'),
    i18nKey: 'serilog_reset_cache_success',
    getVars: (m): Record<string, string | number> => {
      const match = /\d+/.exec(m);
      return match ? { count: match[0] } : {};
    },
    enFallback: (m) => {
      const match = /\d+/.exec(m);
      return match
        ? `Cache and search index rebuilt for all services (${match[0]} records).`
        : 'Cache and search index rebuilt for all services.';
    },
  },
  {
    test: (m) => m.includes('کش ترجمه‌های i18next با موفقیت ریست شد'),
    i18nKey: 'lang_dash_cache_reset_ok',
    enFallback: 'i18next translation cache reset successfully.',
  },
  {
    test: (m) => m.includes('تنظیم Redis با موفقیت'),
    i18nKey: 'infra_save_success',
    enFallback: 'Cache configuration saved successfully.',
  },
  {
    test: (m) => m.includes('تنظیم Elasticsearch با موفقیت'),
    i18nKey: 'infra_save_success',
    enFallback: 'Search index configuration saved successfully.',
  },
  {
    test: (m) => m.includes('تاییدیه') && m.includes('لغو شد'),
    i18nKey: 'approval_unlocked_toast',
    enFallback: 'Approval revoked; record is now unlocked.',
  },
  {
    test: (m) => (m.includes('تایید شد') || m.includes('تأیید شد')) && m.includes('قفل'),
    i18nKey: 'approval_locked_toast',
    enFallback: 'Record approved and locked against deletion.',
  },
  {
    test: (m) => m.includes('لاگ به عنوان برطرف‌شده علامت‌گذاری شد') || m.includes('لاگ به عنوان برطرف شده علامت گذاری شد'),
    i18nKey: 'diag_msg_resolved',
    enFallback: 'Diagnostic log marked as resolved.',
  },
  {
    test: (m) => m.includes('وضعیت لاگ به باز تغییر یافت'),
    i18nKey: 'diag_msg_reopened',
    enFallback: 'Diagnostic log status changed to Open.',
  },
  {
    test: (m) => m.includes('لاگ به صورت یکجا برطرف‌شده علامت‌گذاری شد') || m.includes('لاگ به صورت یکجا برطرف شده'),
    i18nKey: 'diag_msg_bulk_resolved',
    getVars: (m): Record<string, string | number> => {
      const match = /\d+/.exec(m);
      return match ? { count: match[0] } : {};
    },
    enFallback: (m) => {
      const match = /\d+/.exec(m);
      return match
        ? `${match[0]} diagnostic log(s) marked as resolved.`
        : 'Selected diagnostic logs marked as resolved.';
    },
  },
  {
    test: (m) => m.includes('لاگ به صورت یکجا به باز تغییر یافت'),
    i18nKey: 'diag_msg_bulk_reopened',
    getVars: (m): Record<string, string | number> => {
      const match = /\d+/.exec(m);
      return match ? { count: match[0] } : {};
    },
    enFallback: (m) => {
      const match = /\d+/.exec(m);
      return match
        ? `${match[0]} diagnostic log(s) reopened.`
        : 'Selected diagnostic logs reopened.';
    },
  },
  {
    test: (m) => m.includes('هیچ لاگی با شناسه‌های ارسالی یافت نشد'),
    i18nKey: 'diag_msg_no_logs_found',
    enFallback: 'No diagnostic logs found for the specified IDs.',
  },
  {
    test: (m) => m.includes('امکان حذف لاگ‌های تأییدشده وجود ندارد') || m.includes('امکان حذف لاگ های تایید شده وجود ندارد'),
    i18nKey: 'diag_msg_delete_approved_blocked',
    enFallback: 'Cannot delete approved logs; unlock approval first.',
  },
  {
    test: (m) => m.includes('کم‌اهمیت قابل پاک کردن هستند') || m.includes('موارد پراهمیت و بحرانی حذف نمی‌شوند'),
    i18nKey: 'diag_delete_protected_importance',
    enFallback: 'Only low-importance errors and warnings can be deleted; high-importance and critical items are protected.',
  },
  {
    test: (m) => m.includes('لاگ کم‌اهمیت قدیمی به سطل زباله منتقل شد'),
    i18nKey: 'diag_msg_purge_moved',
    getVars: (m): Record<string, string | number> => {
      const match = /\d+/.exec(m);
      return match ? { count: match[0] } : {};
    },
    enFallback: (m) => {
      const match = /\d+/.exec(m);
      return match
        ? `Moved ${match[0]} old low-importance log(s) to trash.`
        : 'Old low-importance logs moved to trash.';
    },
  },
  {
    test: (m) => m.includes('لاگ کم‌اهمیت به‌صورت دائمی پاک شد'),
    i18nKey: 'diag_msg_bulk_deleted_perm',
    getVars: (m): Record<string, string | number> => {
      const match = /\d+/.exec(m);
      return match ? { count: match[0] } : {};
    },
    enFallback: (m) => {
      const match = /\d+/.exec(m);
      return match
        ? `Permanently deleted ${match[0]} low-importance log(s).`
        : 'Low-importance logs permanently deleted.';
    },
  },
  {
    test: (m) => m.includes('لاگ به سطل زباله منتقل شد'),
    i18nKey: 'diag_msg_bulk_moved_trash',
    getVars: (m): Record<string, string | number> => {
      const match = /\d+/.exec(m);
      return match ? { count: match[0] } : {};
    },
    enFallback: (m) => {
      const match = /\d+/.exec(m);
      return match
        ? `Moved ${match[0]} log(s) to trash (recoverable).`
        : 'Logs moved to trash (recoverable).';
    },
  },
  {
    test: (m) => m.includes('رکوردی برای حذف یافت نشد') || m.includes('لیست شناسه‌ها نمی‌تواند خالی باشد'),
    i18nKey: 'diag_msg_delete_not_found',
    enFallback: 'No matching records found to delete.',
  },
  {
    test: (m) => m.includes('برای این کد خطا لاگ بازی یافت نشد'),
    i18nKey: 'diag_msg_no_open_by_code',
    enFallback: 'No open logs found for this error code.',
  },
  {
    test: (m) => m.includes('لاگ باز کد خطا') && (m.includes('برطرف') || m.includes('بسته')),
    i18nKey: 'diag_msg_resolved_by_code',
    getVars: (m): Record<string, string | number> => {
      const match = /\d+/.exec(m);
      return match ? { count: match[0] } : {};
    },
    enFallback: (m) => {
      const match = /\d+/.exec(m);
      return match
        ? `Resolved ${match[0]} open log(s) for this error code.`
        : 'All open logs for this error code were resolved.';
    },
  },
  {
    test: (m) => m.includes('لاگ یافت نشد'),
    i18nKey: 'diag_msg_not_found',
    enFallback: 'Diagnostic log not found.',
  },
  {
    test: (m) => m.includes('تنظیمات Ocelot با موفقیت از دیتابیس بازخوانی'),
    i18nKey: 'ocelot_reload_success',
    enFallback: 'Ocelot configuration reloaded and synced from database.',
  },
  {
    test: (m) => m.includes('تصویر شاعر') && (m.includes('تکراری') || m.includes('قبلاً ثبت شده')),
    i18nKey: 'poetry_image_duplicate',
    enFallback: 'Image already exists; existing media entry linked.',
  },
  {
    test: (m) => m.includes('تصویر شاعر') && m.includes('ذخیره شد'),
    i18nKey: 'poetry_image_saved',
    enFallback: 'Poet image saved successfully.',
  },
  {
    test: (m) => m.includes('رسانه') && (m.includes('تکراری') || m.includes('موجود')),
    i18nKey: 'poetry_media_duplicate',
    enFallback: 'Image already exists in media library; existing file reused.',
  },
  {
    test: (m) => m.includes('رسانه') && (m.includes('ذخیره شد') || m.includes('آپلود شد')),
    i18nKey: 'poetry_media_saved',
    enFallback: 'Media file uploaded successfully.',
  },
  {
    test: (m) => m.includes('تصویر برای این شاعر به عنوان پیش‌فرض') || m.includes('تصویر اصلی تنظیم شد'),
    i18nKey: 'poetry_image_set_primary',
    enFallback: 'Primary poet image updated.',
  },
  {
    test: (m) => m.includes('این شاعر تأیید و قفل شده') || m.includes('این اثر تأیید و قفل شده') || m.includes('تأیید و قفل شده است'),
    i18nKey: 'poetry_approved_delete_blocked',
    enFallback: 'Record is approved and locked; unlock approval before deleting.',
  },
  {
    test: (m) => m.includes('کشور') && (m.includes('تایید شده') || m.includes('تأیید شده')) && m.includes('حذف'),
    i18nKey: 'countries_delete_approved_blocked',
    enFallback: 'Cannot delete an approved country; revoke approval first.',
  },
  {
    test: (m) => m.includes('کشور با موفقیت'),
    i18nKey: 'countries_save_success',
    enFallback: 'Country saved successfully.',
  },
  {
    test: (m) => m.includes('با موفقیت بازیابی شد'),
    i18nKey: 'trash_restore_success',
    enFallback: 'Restored from trash successfully.',
  },
  {
    test: (m) => m.includes('به صورت دائمی') || m.includes('پاک‌سازی دائمی'),
    i18nKey: 'trash_permanent_success',
    enFallback: 'Permanently deleted.',
  },
  {
    test: (m) => m.includes('با موفقیت حذف شد') || m.includes('به سطل زباله منتقل شد') || m.includes('به سطل آشغال منتقل شد'),
    i18nKey: 'codes_delete_success',
    enFallback: 'Moved to trash successfully.',
  },
  {
    test: (m) => m.includes('با موفقیت ویرایش شد') || m.includes('با موفقیت ثبت شد') || m.includes('با موفقیت ذخیره شد'),
    i18nKey: 'infra_save_success',
    enFallback: 'Saved successfully.',
  },
];

export interface ResolveBackendMessageOptions {
  t?: (key: string, vars?: Record<string, string | number>) => string;
  languageCode?: string;
  fallback?: string;
}

export function resolveBackendMessage(
  rawMessage: unknown,
  options?: ResolveBackendMessageOptions
): string {
  let rawText = '';
  if (typeof rawMessage === 'string') {
    rawText = rawMessage;
  } else if (Array.isArray(rawMessage)) {
    rawText = rawMessage
      .map((x) => (typeof x === 'string' ? x : x?.message || x?.Message || ''))
      .filter(Boolean)
      .join(' | ');
  } else if (rawMessage && typeof rawMessage === 'object') {
    const obj = rawMessage as Record<string, unknown>;
    const inner = obj.message ?? obj.Message ?? obj.title;
    if (typeof inner === 'string') rawText = inner;
    else if (inner && typeof inner === 'object') {
      const nested = inner as Record<string, unknown>;
      rawText = String(nested.message ?? nested.Message ?? '');
    }
  }

  const repaired = fixUtf8Mojibake(rawText.trim());
  const fallback = options?.fallback ? fixUtf8Mojibake(options.fallback) : '';
  const lang = detectActiveUiLanguage(options?.languageCode);
  const isFa = lang.startsWith('fa');

  if (!repaired) return fallback;

  const matchedRule = BACKEND_MESSAGE_RULES.find((r) => r.test(repaired));
  if (matchedRule) {
    if (!isFa) {
      const vars = matchedRule.getVars ? matchedRule.getVars(repaired) : undefined;
      const translated = options?.t?.(matchedRule.i18nKey, vars);
      if (translated && translated !== matchedRule.i18nKey && !/[\u0600-\u06FF]/.test(translated)) {
        return translated;
      }
      return typeof matchedRule.enFallback === 'function'
        ? matchedRule.enFallback(repaired)
        : matchedRule.enFallback;
    }
    return repaired;
  }

  // If non-Persian UI receives unmapped Persian backend text and a localized fallback was provided, prefer fallback
  if (!isFa && /[\u0600-\u06FF]/.test(repaired) && fallback && !/[\u0600-\u06FF]/.test(fallback)) {
    return fallback;
  }

  return repaired;
}
