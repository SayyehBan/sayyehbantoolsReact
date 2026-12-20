import { fixUtf8Mojibake, detectActiveUiLanguage } from '../i18n/backendMessageLocalizer';
import type { MuiTranslateVars } from '../mui/muiI18n';

export type AuditTranslateFn = (
  key: string,
  fallbackFa: string,
  fallbackEn: string,
  vars?: MuiTranslateVars
) => string;

interface AuditPatternRule {
  patterns: RegExp[];
  i18nKey: string;
  fa: string;
  en: string;
  mapVars: (match: RegExpMatchArray) => MuiTranslateVars;
}

const AUDIT_TEXT_RULES: readonly AuditPatternRule[] = [
  // System Restart & Ocelot Reload
  {
    patterns: [
      /^راه‌اندازی مجدد سرویس (.+?) به درخواست کاربر$/u,
      /^Restarted (.+?) service by user request$/i,
    ],
    i18nKey: 'sb_audit_msg_system_restart',
    fa: 'راه‌اندازی مجدد سرویس {{service}} به درخواست کاربر',
    en: 'Restarted {{service}} service by user request',
    mapVars: (m) => ({ service: m[1] }),
  },
  {
    patterns: [
      /^بازخوانی کامل Ocelot \((\d+) مسیر فعال\)$/u,
      /^Full Ocelot reload \((\d+) active routes?\)$/i,
    ],
    i18nKey: 'sb_audit_msg_ocelot_reload',
    fa: 'بازخوانی کامل Ocelot ({{count}} مسیر فعال)',
    en: 'Full Ocelot reload ({{count}} active routes)',
    mapVars: (m) => ({ count: m[1] }),
  },

  // Services & Service Translations
  {
    patterns: [
      /^ثبت سرویس جدید '([^']+)'$/u,
      /^ثبت سرویس جدید:\s*(.+)$/u,
      /^Created new service '([^']+)'$/i,
      /^Created service:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_service_insert',
    fa: 'ثبت سرویس جدید «{{name}}»',
    en: "Created new service '{{name}}'",
    mapVars: (m) => ({ name: m[1] }),
  },
  {
    patterns: [
      /^ویرایش سرویس #(\d+)\s+'([^']+)'$/u,
      /^ویرایش سرویس #(\d+):\s*(.+)$/u,
      /^Updated service #(\d+)\s+'([^']+)'$/i,
      /^Updated service #(\d+):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_service_update',
    fa: 'ویرایش سرویس #{{id}} «{{name}}»',
    en: "Updated service #{{id}} '{{name}}'",
    mapVars: (m) => ({ id: m[1], name: m[2] }),
  },
  {
    patterns: [
      /^ثبت\/ویرایش ترجمه سرویس #(\d+)\s*\(([^)]+)\):\s*(.+)$/u,
      /^Upserted service #(\d+) translation \(([^)]+)\):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_service_trans_upsert_detail',
    fa: 'ثبت/ویرایش ترجمه سرویس #{{id}} ({{lang}}): {{title}}',
    en: 'Upserted service #{{id}} translation ({{lang}}): {{title}}',
    mapVars: (m) => ({ id: m[1], lang: m[2], title: m[3] }),
  },
  {
    patterns: [
      /^ثبت\/ویرایش ترجمه سرویس #(\d+)\s*\(([^)]+)\)$/u,
      /^Upserted service #(\d+) translation \(([^)]+)\)$/i,
    ],
    i18nKey: 'sb_audit_msg_service_trans_upsert',
    fa: 'ثبت/ویرایش ترجمه سرویس #{{id}} ({{lang}})',
    en: 'Upserted service #{{id}} translation ({{lang}})',
    mapVars: (m) => ({ id: m[1], lang: m[2] }),
  },
  {
    patterns: [
      /^حذف ترجمه سرویس #(\d+)\s*\(([^)]+)\):\s*(.*)$/u,
      /^Deleted service #(\d+) translation \(([^)]+)\):\s*(.*)$/i,
    ],
    i18nKey: 'sb_audit_msg_service_trans_delete_detail',
    fa: 'حذف ترجمه سرویس #{{id}} ({{lang}}): {{title}}',
    en: 'Deleted service #{{id}} translation ({{lang}}): {{title}}',
    mapVars: (m) => ({ id: m[1], lang: m[2], title: m[3] || '-' }),
  },
  {
    patterns: [
      /^حذف ترجمه سرویس #(\d+)\s*\(([^)]+)\)$/u,
      /^Deleted service #(\d+) translation \(([^)]+)\)$/i,
    ],
    i18nKey: 'sb_audit_msg_service_trans_delete',
    fa: 'حذف ترجمه سرویس #{{id}} ({{lang}})',
    en: 'Deleted service #{{id}} translation ({{lang}})',
    mapVars: (m) => ({ id: m[1], lang: m[2] }),
  },

  // Routes & Route Translations
  {
    patterns: [
      /^ثبت مسیر جدید '([^']+)' -> (.+)$/u,
      /^Created new route '([^']+)' -> (.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_route_insert_detail',
    fa: 'ثبت مسیر جدید «{{path}}» -> {{target}}',
    en: "Created new route '{{path}}' -> {{target}}",
    mapVars: (m) => ({ path: m[1], target: m[2] }),
  },
  {
    patterns: [
      /^ثبت مسیر Ocelot:\s*(.+)$/u,
      /^Created Ocelot route:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_route_insert',
    fa: 'ثبت مسیر Ocelot: {{path}}',
    en: 'Created Ocelot route: {{path}}',
    mapVars: (m) => ({ path: m[1] }),
  },
  {
    patterns: [
      /^ویرایش مسیر #(\d+)\s+'([^']+)'\s*\(Active=([^)]+)\)$/u,
      /^Updated route #(\d+)\s+'([^']+)'\s*\(Active=([^)]+)\)$/i,
    ],
    i18nKey: 'sb_audit_msg_route_update_detail',
    fa: 'ویرایش مسیر #{{id}} «{{path}}» (Active={{active}})',
    en: "Updated route #{{id}} '{{path}}' (Active={{active}})",
    mapVars: (m) => ({ id: m[1], path: m[2], active: m[3] }),
  },
  {
    patterns: [
      /^ویرایش مسیر Ocelot #(\d+):\s*(.+)$/u,
      /^Updated Ocelot route #(\d+):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_route_update',
    fa: 'ویرایش مسیر Ocelot #{{id}}: {{path}}',
    en: 'Updated Ocelot route #{{id}}: {{path}}',
    mapVars: (m) => ({ id: m[1], path: m[2] }),
  },
  {
    patterns: [
      /^ثبت\/ویرایش ترجمه مسیر #(\d+)\s*\(([^)]+)\):\s*(.+)$/u,
      /^Upserted route #(\d+) translation \(([^)]+)\):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_route_trans_upsert_detail',
    fa: 'ثبت/ویرایش ترجمه مسیر #{{id}} ({{lang}}): {{title}}',
    en: 'Upserted route #{{id}} translation ({{lang}}): {{title}}',
    mapVars: (m) => ({ id: m[1], lang: m[2], title: m[3] }),
  },
  {
    patterns: [
      /^ثبت\/ویرایش ترجمه مسیر #(\d+)\s*\(([^)]+)\)$/u,
      /^Upserted route #(\d+) translation \(([^)]+)\)$/i,
    ],
    i18nKey: 'sb_audit_msg_route_trans_upsert',
    fa: 'ثبت/ویرایش ترجمه مسیر #{{id}} ({{lang}})',
    en: 'Upserted route #{{id}} translation ({{lang}})',
    mapVars: (m) => ({ id: m[1], lang: m[2] }),
  },
  {
    patterns: [
      /^حذف ترجمه مسیر #(\d+)\s*\(([^)]+)\):\s*(.*)$/u,
      /^Deleted route #(\d+) translation \(([^)]+)\):\s*(.*)$/i,
    ],
    i18nKey: 'sb_audit_msg_route_trans_delete_detail',
    fa: 'حذف ترجمه مسیر #{{id}} ({{lang}}): {{title}}',
    en: 'Deleted route #{{id}} translation ({{lang}}): {{title}}',
    mapVars: (m) => ({ id: m[1], lang: m[2], title: m[3] || '-' }),
  },
  {
    patterns: [
      /^حذف ترجمه مسیر #(\d+)\s*\(([^)]+)\)$/u,
      /^Deleted route #(\d+) translation \(([^)]+)\)$/i,
    ],
    i18nKey: 'sb_audit_msg_route_trans_delete',
    fa: 'حذف ترجمه مسیر #{{id}} ({{lang}})',
    en: 'Deleted route #{{id}} translation ({{lang}})',
    mapVars: (m) => ({ id: m[1], lang: m[2] }),
  },

  // API Cards & Card Translations
  {
    patterns: [
      /^ثبت\/ویرایش کارت API '([^']+)'\s*\(([^)]+)\)$/u,
      /^Upserted API card '([^']+)'\s*\(([^)]+)\)$/i,
    ],
    i18nKey: 'sb_audit_msg_apicard_upsert_detail',
    fa: 'ثبت/ویرایش کارت API «{{key}}» ({{endpoint}})',
    en: "Upserted API card '{{key}}' ({{endpoint}})",
    mapVars: (m) => ({ key: m[1], endpoint: m[2] }),
  },
  {
    patterns: [
      /^ثبت\/ویرایش کارت API:\s*(.+)$/u,
      /^Upserted API card:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_apicard_upsert',
    fa: 'ثبت/ویرایش کارت API: {{key}}',
    en: 'Upserted API card: {{key}}',
    mapVars: (m) => ({ key: m[1] }),
  },
  {
    patterns: [
      /^ثبت\/ویرایش ترجمه کارت API #(\d+)\s*\(([^)]+)\):\s*(.*)$/u,
      /^Upserted API card #(\d+) translation \(([^)]+)\):\s*(.*)$/i,
    ],
    i18nKey: 'sb_audit_msg_apicard_trans_upsert',
    fa: 'ثبت/ویرایش ترجمه کارت API #{{id}} ({{lang}}): {{title}}',
    en: 'Upserted API card #{{id}} translation ({{lang}}): {{title}}',
    mapVars: (m) => ({ id: m[1], lang: m[2], title: m[3] || '-' }),
  },

  // Global Configurations
  {
    patterns: [
      /^ثبت تنظیمات عمومی '([^']+)'$/u,
      /^ثبت تنظیم عمومی:\s*(.+)$/u,
      /^Created global configuration '([^']+)'$/i,
      /^Created global configuration:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_global_insert',
    fa: 'ثبت تنظیم عمومی: {{url}}',
    en: 'Created global configuration: {{url}}',
    mapVars: (m) => ({ url: m[1] }),
  },
  {
    patterns: [
      /^ویرایش تنظیمات عمومی #(\d+)\s+'([^']+)'$/u,
      /^ویرایش تنظیم عمومی #(\d+):\s*(.+)$/u,
      /^Updated global configuration #(\d+)\s+'([^']+)'$/i,
      /^Updated global configuration #(\d+):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_global_update',
    fa: 'ویرایش تنظیم عمومی #{{id}}: {{url}}',
    en: 'Updated global configuration #{{id}}: {{url}}',
    mapVars: (m) => ({ id: m[1], url: m[2] }),
  },

  // CORS
  {
    patterns: [
      /^ثبت دامنه مجاز CORS '([^']+)'$/u,
      /^ثبت CORS:\s*(.+)$/u,
      /^Created CORS origin '([^']+)'$/i,
      /^Created CORS origin:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_cors_insert',
    fa: 'ثبت دامنه مجاز CORS: {{url}}',
    en: 'Created CORS origin: {{url}}',
    mapVars: (m) => ({ url: m[1] }),
  },
  {
    patterns: [
      /^ویرایش دامنه مجاز CORS #(\d+)\s+'([^']+)'$/u,
      /^ویرایش CORS #(\d+):\s*(.+)$/u,
      /^Updated CORS origin #(\d+)\s+'([^']+)'$/i,
      /^Updated CORS origin #(\d+):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_cors_update',
    fa: 'ویرایش دامنه مجاز CORS #{{id}}: {{url}}',
    en: 'Updated CORS origin #{{id}}: {{url}}',
    mapVars: (m) => ({ id: m[1], url: m[2] }),
  },
  {
    patterns: [
      /^ثبت گروهی CORS$/u,
      /^Bulk upserted CORS origins$/i,
    ],
    i18nKey: 'sb_audit_msg_cors_bulk',
    fa: 'ثبت گروهی CORS',
    en: 'Bulk upserted CORS origins',
    mapVars: () => ({}),
  },

  // Search Engine & Cache configuration audit patterns
  {
    patterns: [
      /^ثبت تنظیمات Elasticsearch '([^']+)'$/u,
      /^ثبت تنظیمات Elasticsearch:\s*(.+)$/u,
      /^Created Elasticsearch config '([^']+)'$/i,
      /^Created Elasticsearch config:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_elastic_insert',
    fa: 'ثبت تنظیمات موتور جستجو: {{url}}',
    en: 'Created search index config: {{url}}',
    mapVars: (m) => ({ url: m[1] }),
  },
  {
    patterns: [
      /^ویرایش تنظیمات Elasticsearch #(\d+)\s+'([^']+)'$/u,
      /^ویرایش تنظیمات Elasticsearch #(\d+):\s*(.+)$/u,
      /^Updated Elasticsearch config #(\d+)\s+'([^']+)'$/i,
      /^Updated Elasticsearch config #(\d+):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_elastic_update',
    fa: 'ویرایش تنظیمات موتور جستجو #{{id}}: {{url}}',
    en: 'Updated search index config #{{id}}: {{url}}',
    mapVars: (m) => ({ id: m[1], url: m[2] }),
  },
  {
    patterns: [
      /^ثبت تنظیمات Redis '([^']+)'$/u,
      /^ثبت تنظیمات Redis:\s*(.+)$/u,
      /^Created Redis config '([^']+)'$/i,
      /^Created Redis config:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_redis_insert',
    fa: 'ثبت تنظیمات کش: {{url}}',
    en: 'Created cache config: {{url}}',
    mapVars: (m) => ({ url: m[1] }),
  },
  {
    patterns: [
      /^ویرایش تنظیمات Redis #(\d+)\s+'([^']+)'$/u,
      /^ویرایش تنظیمات Redis #(\d+):\s*(.+)$/u,
      /^Updated Redis config #(\d+)\s+'([^']+)'$/i,
      /^Updated Redis config #(\d+):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_redis_update',
    fa: 'ویرایش تنظیمات کش #{{id}}: {{url}}',
    en: 'Updated cache config #{{id}}: {{url}}',
    mapVars: (m) => ({ id: m[1], url: m[2] }),
  },

  // Generic Trash / Restore / Permanent Delete across entities (Services, Routes, GlobalConfig, CORS, Elastic, Redis)
  {
    patterns: [
      /^حذف دائمی (سرویس(?:\(ها\)|‌ها)|مسیر(?:\(ها\)|‌ها)|تنظیمات عمومی|تنظیم Elasticsearch|تنظیم Redis|CORS):\s*(.+)$/u,
      /^Permanently deleted (service\(s\)|route\(s\)|global config\(s\)|Elasticsearch config\(s\)|Redis config\(s\)|CORS origin\(s\)):\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_entity_perm_delete',
    fa: 'حذف دائمی {{entity}}: {{ids}}',
    en: 'Permanently deleted {{entity}}: {{ids}}',
    mapVars: (m) => ({ entity: m[1], ids: m[2] }),
  },
  {
    patterns: [
      /^انتقال (سرویس(?:\(ها\)|‌ها)|مسیر(?:\(ها\)|‌ها)|تنظیمات عمومی|تنظیم Elasticsearch|تنظیم Redis|CORS) به سطل زباله:\s*(.+)$/u,
      /^Moved (service\(s\)|route\(s\)|global config\(s\)|Elasticsearch config\(s\)|Redis config\(s\)|CORS origin\(s\)) to trash:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_entity_soft_delete',
    fa: 'انتقال {{entity}} به سطل زباله: {{ids}}',
    en: 'Moved {{entity}} to trash: {{ids}}',
    mapVars: (m) => ({ entity: m[1], ids: m[2] }),
  },
  {
    patterns: [
      /^بازیابی (سرویس(?:\(ها\)|‌ها)|مسیر(?:\(ها\)|‌ها)|تنظیمات عمومی|تنظیم Elasticsearch|تنظیم Redis|CORS) از سطل زباله:\s*(.+)$/u,
      /^Restored (service\(s\)|route\(s\)|global config\(s\)|Elasticsearch config\(s\)|Redis config\(s\)|CORS origin\(s\)) from trash:\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_entity_restore',
    fa: 'بازیابی {{entity}} از سطل زباله: {{ids}}',
    en: 'Restored {{entity}} from trash: {{ids}}',
    mapVars: (m) => ({ entity: m[1], ids: m[2] }),
  },

  // API_Language Translation History patterns
  {
    patterns: [
      /^ترجمه \[([^\]]+)\] کلید '([^']+)':\s*(.+?)\s*←\s*(.+)$/u,
      /^Translated \[([^\]]+)\] key '([^']+)':\s*(.+?)\s*->\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_lang_trans_diff',
    fa: 'ترجمه [{{lang}}] کلید «{{key}}»: {{from}} ← {{to}}',
    en: "Translated [{{lang}}] key '{{key}}': {{from}} -> {{to}}",
    mapVars: (m) => ({ lang: m[1], key: m[2], from: m[3], to: m[4] }),
  },
  {
    patterns: [
      /^ثبت ترجمه \[([^\]]+)\] کلید '([^']+)':\s*(.+)$/u,
      /^Saved \[([^\]]+)\] translation for key '([^']+)':\s*(.+)$/i,
    ],
    i18nKey: 'sb_audit_msg_lang_trans_save',
    fa: 'ثبت ترجمه [{{lang}}] کلید «{{key}}»: {{to}}',
    en: "Saved [{{lang}}] translation for key '{{key}}': {{to}}",
    mapVars: (m) => ({ lang: m[1], key: m[2], to: m[3] }),
  },
  {
    patterns: [
      /^سرویس ترجمه '([^']+)'\s*\(([^)]+)\)\s*ذخیره\/ویرایش شد\.?$/u,
      /^ثبت\/ویرایش سرویس ترجمه:\s*([^\s(]+)\s*\(([^)]+)\)$/u,
      /^Saved translation service '([^']+)'\s*\(([^)]+)\)\.?$/i,
    ],
    i18nKey: 'sb_audit_msg_lang_service_upsert',
    fa: 'ثبت/ویرایش سرویس ترجمه «{{code}}» ({{name}})',
    en: "Saved translation service '{{code}}' ({{name}})",
    mapVars: (m) => ({ code: m[1], name: m[2] }),
  },
  {
    patterns: [
      /^تأیید(?:یه)? کلید #(\d+)\s*\(([^)]+)\) لغو شد\.?$/u,
      /^Revoked approval for key #(\d+)\s*\(([^)]+)\)\.?$/i,
    ],
    i18nKey: 'sb_audit_msg_lang_key_unapprove',
    fa: 'تأییدیه کلید #{{id}} ({{lang}}) لغو شد.',
    en: 'Revoked approval for key #{{id}} ({{lang}}).',
    mapVars: (m) => ({ id: m[1], lang: m[2] }),
  },
  {
    patterns: [
      /^کلید #(\d+)\s*\(([^)]+)\) تأیید و در برابر حذف قفل شد\.?$/u,
      /^Approved and locked key #(\d+)\s*\(([^)]+)\)\.?$/i,
    ],
    i18nKey: 'sb_audit_msg_lang_key_approve',
    fa: 'کلید #{{id}} ({{lang}}) تأیید و در برابر حذف قفل شد.',
    en: 'Approved and locked key #{{id}} ({{lang}}).',
    mapVars: (m) => ({ id: m[1], lang: m[2] }),
  },
];

const ENTITY_LABEL_MAP: Record<string, { fa: string; en: string }> = {
  'سرویس(ها)': { fa: 'سرویس(ها)', en: 'service(s)' },
  'سرویس‌ها': { fa: 'سرویس‌ها', en: 'services' },
  'service(s)': { fa: 'سرویس(ها)', en: 'service(s)' },
  'مسیر(ها)': { fa: 'مسیر(ها)', en: 'route(s)' },
  'مسیرها': { fa: 'مسیرها', en: 'routes' },
  'route(s)': { fa: 'مسیر(ها)', en: 'route(s)' },
  'تنظیمات عمومی': { fa: 'تنظیمات عمومی', en: 'global config(s)' },
  'global config(s)': { fa: 'تنظیمات عمومی', en: 'global config(s)' },
  'تنظیم elasticsearch': { fa: 'تنظیم موتور جستجو', en: 'search index config(s)' },
  'elasticsearch config(s)': { fa: 'تنظیم موتور جستجو', en: 'search index config(s)' },
  'تنظیم redis': { fa: 'تنظیم کش', en: 'cache config(s)' },
  'redis config(s)': { fa: 'تنظیم کش', en: 'cache config(s)' },
  'cors': { fa: 'CORS', en: 'CORS origin(s)' },
  'cors origin(s)': { fa: 'CORS', en: 'CORS origin(s)' },
};

/**
 * Localizes Audit & Entity History Summary / ChangesDescription strings across 99 languages.
 * Supports historical Persian rows, newly stored English rows, and UTF-8 mojibake repair.
 */
export function localizeAuditText(
  rawText: string | null | undefined,
  options?: {
    mt?: AuditTranslateFn;
    languageCode?: string;
  }
): string {
  if (!rawText || typeof rawText !== 'string') return '';
  const repaired = fixUtf8Mojibake(rawText.trim());
  if (!repaired) return '';

  const lang = detectActiveUiLanguage(options?.languageCode);
  const isFa = lang.startsWith('fa');

  const translate: AuditTranslateFn =
    options?.mt ||
    ((_key, fa, en, vars) => {
      const tpl = isFa ? fa : en;
      if (!vars) return tpl;
      return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) =>
        vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
      );
    });

  for (const rule of AUDIT_TEXT_RULES) {
    for (const pattern of rule.patterns) {
      const match = pattern.exec(repaired);
      if (match) {
        const vars = rule.mapVars(match);
        if (typeof vars.entity === 'string') {
          const mapped = ENTITY_LABEL_MAP[vars.entity.toLowerCase()];
          if (mapped) {
            vars.entity = isFa ? mapped.fa : mapped.en;
          }
        }
        return translate(rule.i18nKey, rule.fa, rule.en, vars);
      }
    }
  }

  // Fallback for SQL SetApproval messages stored in Summary/ChangesDescription
  if (repaired.includes('تایید شد') || repaired.includes('تأیید شد')) {
    if (repaired.includes('قفل')) {
      return translate(
        'approval_locked_toast',
        repaired,
        'Record approved and locked against deletion.'
      );
    }
  }
  if (repaired.includes('تاییدیه') && repaired.includes('لغو شد')) {
    return translate(
      'approval_unlocked_toast',
      repaired,
      'Approval revoked; record is now unlocked.'
    );
  }
  if (repaired.includes('Approved and locked')) {
    return translate(
      'approval_locked_toast',
      'رکورد با موفقیت تأیید و در برابر حذف قفل شد.',
      repaired
    );
  }
  if (repaired.includes('Approval revoked')) {
    return translate(
      'approval_unlocked_toast',
      'تأییدیه رکورد لغو و قفل حذف باز شد.',
      repaired
    );
  }

  return repaired;
}
