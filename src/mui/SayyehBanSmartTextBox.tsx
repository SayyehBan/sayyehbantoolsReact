import React, { useCallback, useEffect, useState } from 'react';
import { TextField, TextFieldProps } from '@mui/material';
import { toEnglishDigits } from '../converters/stringExtensions';
import { getJalaliMonthLength } from '../dateTime/shahanshahi';
import { useMuiTranslator } from './muiI18n';
import { MONO_FONT } from './theme';

export type SmartInputType =
  | 'Normal'
  | 'CharacterOnly'
  | 'Numeric'
  | 'Money'
  | 'Date'
  | 'Float'
  | 'Percent'
  | 'IP'
  | 'IPv4'
  | 'IPv6';

export interface SayyehBanSmartTextBoxProps
  extends Omit<TextFieldProps, 'type' | 'inputProps'> {
  /** Input restriction mode matching SayehBanTools Windows SmartTextBox. */
  inputType?: SmartInputType;
  /** When inputType='Date', true validates Gregorian YYYY/MM/DD; false validates Jalali/Shamsi. */
  isGregorianDate?: boolean;
  /** When inputType is 'IP' | 'IPv4' | 'IPv6', allows CIDR suffix such as /24 or /64 (default: false). */
  allowCidr?: boolean;
  /** Validate IPv4/IPv6 format on blur when inputType is 'IP' | 'IPv4' | 'IPv6' (default: true). */
  validateIpOnBlur?: boolean;
  /** Optional watermark / fallback placeholder when placeholder is not explicitly set. */
  watermark?: string;
  /** Maximum character length (enforced on typing and paste). */
  maxLength?: number;
  /** Allow leading minus sign for Numeric / Float (default: false). */
  allowNegative?: boolean;
  /** Optional numeric lower bound validated on blur (Numeric / Float / Percent / Money). */
  min?: number;
  /** Optional numeric upper bound validated on blur (Numeric / Float / Percent / Money). */
  max?: number;
  /** Language hint ('fa', 'en', ...) for localized hints and validation messages. */
  languageCode?: string;
  /** Validate date completeness and calendar validity on blur when inputType='Date' (default: true). */
  validateDateOnBlur?: boolean;
  /** Move focus to next focusable control on Enter when single-line (default: false). */
  enterToTab?: boolean;
  /** Fires alongside standard onChange with (formattedValue, unformattedValue). */
  onSmartChange?: (formattedValue: string, unformattedValue: string) => void;
  /** Callback when date/range validation detects an invalid value on blur. */
  onValidationError?: (message: string | null) => void;
  /** Additional native input attributes. */
  htmlInputProps?: React.InputHTMLAttributes<HTMLInputElement>;
}

/** Extracts raw unformatted value (strips commas from Money). */
export function getSmartUnformattedValue(
  value: unknown,
  inputType: SmartInputType = 'Normal'
): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (inputType === 'Money') {
    return toEnglishDigits(str).replace(/[,،٫\s]/g, '').trim();
  }
  if (inputType === 'Numeric') {
    return toEnglishDigits(str).trim();
  }
  if (inputType === 'Float' || inputType === 'Percent') {
    return toEnglishDigits(str).replace(/٫/g, '.').trim();
  }
  if (inputType === 'IP' || inputType === 'IPv4' || inputType === 'IPv6') {
    return toEnglishDigits(str).trim();
  }
  return str;
}

export function isValidIpV4(raw: string, allowCidr = false): boolean {
  const clean = toEnglishDigits(raw).trim();
  if (!clean) return false;
  let ipPart = clean;
  if (clean.includes('/')) {
    if (!allowCidr) return false;
    const slashParts = clean.split('/');
    if (slashParts.length !== 2) return false;
    const prefixStr = slashParts[1];
    if (!/^\d{1,2}$/.test(prefixStr)) return false;
    const prefix = Number(prefixStr);
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
    ipPart = slashParts[0];
  }
  const octets = ipPart.split('.');
  if (octets.length !== 4) return false;
  return octets.every((o) => /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.test(o));
}

export function isValidIpV6(raw: string, allowCidr = false): boolean {
  const clean = toEnglishDigits(raw).trim();
  if (!clean) return false;
  let ipPart = clean;
  if (clean.includes('/')) {
    if (!allowCidr) return false;
    const slashParts = clean.split('/');
    if (slashParts.length !== 2) return false;
    const prefixStr = slashParts[1];
    if (!/^\d{1,3}$/.test(prefixStr)) return false;
    const prefix = Number(prefixStr);
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128) return false;
    ipPart = slashParts[0];
  }
  if (!ipPart || !ipPart.includes(':')) return false;
  if (ipPart.includes(':::')) return false;

  const doubleColonParts = ipPart.split('::');
  if (doubleColonParts.length > 2) return false;

  const hasCompression = doubleColonParts.length === 2;
  const parseSide = (side: string, allowTrailingV4: boolean): number | null => {
    if (!side) return 0;
    const segs = side.split(':');
    let groupCount = 0;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (!seg) return null;
      if (allowTrailingV4 && i === segs.length - 1 && seg.includes('.')) {
        if (!isValidIpV4(seg, false)) return null;
        groupCount += 2;
      } else {
        if (!/^[0-9a-fA-F]{1,4}$/.test(seg)) return null;
        groupCount += 1;
      }
    }
    return groupCount;
  };

  if (hasCompression) {
    const leftCount = parseSide(doubleColonParts[0], false);
    const rightCount = parseSide(doubleColonParts[1], true);
    if (leftCount === null || rightCount === null) return false;
    return leftCount + rightCount <= 7;
  }

  const totalCount = parseSide(ipPart, true);
  return totalCount === 8;
}

export function isValidIpAddress(
  raw: string,
  mode: 'IP' | 'IPv4' | 'IPv6' = 'IP',
  allowCidr = false
): boolean {
  if (mode === 'IPv4') return isValidIpV4(raw, allowCidr);
  if (mode === 'IPv6') return isValidIpV6(raw, allowCidr);
  return isValidIpV4(raw, allowCidr) || isValidIpV6(raw, allowCidr);
}

function formatMoneyDigits(digits: string, isNeg: boolean): string {
  if (!digits) return isNeg ? '-' : '';
  const stripped = digits.replace(/^0+(?=\d)/, '');
  const grouped = stripped.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return isNeg ? `-${grouped}` : grouped;
}

function formatDateDigits(raw: string): string {
  const digits = toEnglishDigits(raw).replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}/${digits.slice(4)}`;
  return `${digits.slice(0, 4)}/${digits.slice(4, 6)}/${digits.slice(6, 8)}`;
}

/**
 * Strictly sanitizes any string (typed or pasted) according to `inputType`.
 * Ensures strings can never be injected into Numeric/Money/Float/Percent/Date fields,
 * and digits can never be injected into CharacterOnly fields.
 */
export function sanitizeSmartInput(
  raw: string,
  inputType: SmartInputType,
  options?: { allowNegative?: boolean; maxLength?: number; max?: number; allowCidr?: boolean }
): string {
  const str = raw ?? '';
  const allowNeg = Boolean(options?.allowNegative);
  const allowCidr = Boolean(options?.allowCidr);
  const maxLen = options?.maxLength;

  let result = str;

  switch (inputType) {
    case 'CharacterOnly': {
      // Strip all ASCII, Persian, Arabic, and Unicode decimal digits
      result = str.replace(/[0-9\u06F0-\u06F9\u0660-\u0669\p{Nd}]/gu, '');
      break;
    }

    case 'Numeric': {
      const ascii = toEnglishDigits(str);
      const isNeg = allowNeg && ascii.trimStart().startsWith('-');
      const digits = ascii.replace(/\D/g, '');
      result = isNeg ? `-${digits}` : digits;
      break;
    }

    case 'Money': {
      const ascii = toEnglishDigits(str);
      const isNeg = allowNeg && ascii.trimStart().startsWith('-');
      const digits = ascii.replace(/\D/g, '');
      const formatted = formatMoneyDigits(digits, isNeg);
      result = formatted;
      break;
    }

    case 'Float':
    case 'Percent': {
      const ascii = toEnglishDigits(str).replace(/٫/g, '.').replace(/,/g, '.');
      const isNeg = allowNeg && inputType === 'Float' && ascii.trimStart().startsWith('-');
      let cleaned = ascii.replace(/[^0-9.]/g, '');
      const firstDot = cleaned.indexOf('.');
      if (firstDot !== -1) {
        cleaned =
          cleaned.slice(0, firstDot + 1) +
          cleaned.slice(firstDot + 1).replace(/\./g, '');
      }
      if (inputType === 'Percent') {
        const effectiveMaxLen = maxLen ?? 6;
        cleaned = cleaned.slice(0, effectiveMaxLen);
        if (options?.max !== undefined) {
          const num = Number(cleaned);
          if (Number.isFinite(num) && num > options.max) {
            cleaned = String(options.max);
          }
        }
      }
      result = isNeg ? `-${cleaned}` : cleaned;
      break;
    }

    case 'Date': {
      result = formatDateDigits(str);
      break;
    }

    case 'IPv4': {
      const ascii = toEnglishDigits(str).replace(/٫/g, '.');
      const allowed = allowCidr ? /[^0-9./]/g : /[^0-9.]/g;
      let cleaned = ascii.replace(allowed, '').replace(/\.{2,}/g, '.').replace(/^\.+/, '');
      if (allowCidr) {
        const slashIdx = cleaned.indexOf('/');
        if (slashIdx !== -1) {
          cleaned =
            cleaned.slice(0, slashIdx + 1) +
            cleaned.slice(slashIdx + 1).replace(/[^0-9]/g, '').slice(0, 2);
        }
      }
      result = cleaned;
      break;
    }

    case 'IPv6': {
      const ascii = toEnglishDigits(str).replace(/٫/g, '.');
      const allowed = allowCidr ? /[^0-9a-fA-F:./]/g : /[^0-9a-fA-F:.]/g;
      let cleaned = ascii.replace(allowed, '').replace(/:{3,}/g, '::').replace(/\.{2,}/g, '.');
      if (allowCidr) {
        const slashIdx = cleaned.indexOf('/');
        if (slashIdx !== -1) {
          cleaned =
            cleaned.slice(0, slashIdx + 1) +
            cleaned.slice(slashIdx + 1).replace(/[^0-9]/g, '').slice(0, 3);
        }
      }
      result = cleaned;
      break;
    }

    case 'IP': {
      const ascii = toEnglishDigits(str).replace(/٫/g, '.');
      const allowed = allowCidr ? /[^0-9a-fA-F.:/]/g : /[^0-9a-fA-F.:]/g;
      let cleaned = ascii.replace(allowed, '').replace(/:{3,}/g, '::').replace(/\.{2,}/g, '.');
      if (allowCidr) {
        const slashIdx = cleaned.indexOf('/');
        if (slashIdx !== -1) {
          cleaned =
            cleaned.slice(0, slashIdx + 1) +
            cleaned.slice(slashIdx + 1).replace(/[^0-9]/g, '').slice(0, 3);
        }
      }
      result = cleaned;
      break;
    }

    case 'Normal':
    default: {
      result = str;
      break;
    }
  }

  if (typeof maxLen === 'number' && maxLen > 0 && inputType !== 'Date') {
    result = result.slice(0, maxLen);
  }

  return result;
}

function isValidCalendarDate(year: number, month: number, day: number, isGregorian: boolean): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  if (isGregorian) {
    if (year < 1 || year > 9999) return false;
    const d = new Date(Date.UTC(year, month - 1, day));
    return (
      d.getUTCFullYear() === year &&
      d.getUTCMonth() === month - 1 &&
      d.getUTCDate() === day
    );
  }
  if (year < 1 || year > 9999) return false;
  return day <= getJalaliMonthLength(year, month);
}

/**
 * React / MUI equivalent of Windows `SmartTextBox.cs`.
 * Enforces strict input-type rules on keydown, beforeinput, paste, drop, and change.
 */
export const SayyehBanSmartTextBox: React.FC<SayyehBanSmartTextBoxProps> = ({
  inputType = 'Normal',
  isGregorianDate = false,
  allowCidr = false,
  validateIpOnBlur = true,
  watermark,
  placeholder,
  maxLength,
  allowNegative = false,
  min,
  max,
  languageCode,
  validateDateOnBlur = true,
  enterToTab = false,
  value,
  defaultValue,
  onChange,
  onSmartChange,
  onValidationError,
  onKeyDown,
  onPaste,
  onDrop,
  onBlur,
  error,
  helperText,
  slotProps,
  sx,
  multiline,
  ...rest
}) => {
  const { isRtl, mt } = useMuiTranslator(languageCode, 'rtl');
  const [internalError, setInternalError] = useState<string | null>(null);
  const [uncontrolledValue, setUncontrolledValue] = useState<string>(() =>
    sanitizeSmartInput(defaultValue !== undefined ? String(defaultValue) : '', inputType, {
      allowNegative,
      maxLength,
      max,
      allowCidr,
    })
  );

  const isControlled = value !== undefined;
  const currentValue = isControlled ? String(value ?? '') : uncontrolledValue;

  useEffect(() => {
    setInternalError(null);
  }, [inputType, value]);

  const effectiveMaxLength =
    inputType === 'Date'
      ? 10
      : maxLength !== undefined
        ? maxLength
        : inputType === 'Percent'
          ? 6
          : inputType === 'IPv4'
            ? allowCidr ? 18 : 15
            : inputType === 'IPv6' || inputType === 'IP'
              ? allowCidr ? 49 : 45
              : undefined;

  const defaultWatermark = (() => {
    if (placeholder) return placeholder;
    if (watermark) return watermark;
    switch (inputType) {
      case 'Numeric':
        return mt('sb_smart_input_numeric_hint', 'فقط عدد', 'Numbers only');
      case 'CharacterOnly':
        return mt('sb_smart_input_char_hint', 'فقط حروف مجاز است', 'Letters only');
      case 'Money':
        return mt('sb_smart_input_money_hint', 'مبلغ (ریال / تومان)', 'Amount');
      case 'Float':
        return mt('sb_smart_input_float_hint', 'عدد اعشاری (مثال: 1.200)', 'Decimal number (e.g. 1.200)');
      case 'Percent':
        return mt('sb_smart_input_percent_hint', 'درصد %', 'Percent %');
      case 'Date':
        return isGregorianDate
          ? mt('sb_smart_input_date_gregorian_hint', 'YYYY/MM/DD', 'YYYY/MM/DD')
          : mt('sb_smart_input_date_jalali_hint', 'مثال: 1403/01/01', 'e.g. 1403/01/01');
      case 'IPv4':
        return allowCidr
          ? mt('sb_smart_input_ipv4_cidr_hint', 'مثال: 192.168.1.0/24', 'e.g. 192.168.1.0/24')
          : mt('sb_smart_input_ipv4_hint', 'مثال: 192.168.1.1', 'e.g. 192.168.1.1');
      case 'IPv6':
        return allowCidr
          ? mt('sb_smart_input_ipv6_cidr_hint', 'مثال: 2001:db8::/32', 'e.g. 2001:db8::/32')
          : mt('sb_smart_input_ipv6_hint', 'مثال: 2001:db8::1', 'e.g. 2001:db8::1');
      case 'IP':
        return allowCidr
          ? mt('sb_smart_input_ip_cidr_hint', '192.168.1.0/24 یا 2001:db8::/32', '192.168.1.0/24 or 2001:db8::/32')
          : mt('sb_smart_input_ip_hint', 'IPv4 یا IPv6', 'IPv4 or IPv6');
      default:
        return undefined;
    }
  })();

  const isIpInput = inputType === 'IP' || inputType === 'IPv4' || inputType === 'IPv6';
  const isNumericDirection =
    inputType === 'Numeric' ||
    inputType === 'Money' ||
    inputType === 'Float' ||
    inputType === 'Percent' ||
    inputType === 'Date' ||
    isIpInput;

  const emitSanitized = useCallback(
    (nextFormatted: string, syntheticEvent: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (!isControlled) {
        setUncontrolledValue(nextFormatted);
      }
      if (internalError) {
        setInternalError(null);
        onValidationError?.(null);
      }
      const unformatted = getSmartUnformattedValue(nextFormatted, inputType);
      if (syntheticEvent.target && syntheticEvent.target.value !== nextFormatted) {
        syntheticEvent.target.value = nextFormatted;
      }
      onChange?.(syntheticEvent);
      onSmartChange?.(nextFormatted, unformatted);
    },
    [isControlled, internalError, inputType, onChange, onSmartChange, onValidationError]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const raw = e.target.value;
    const sanitized = sanitizeSmartInput(raw, inputType, {
      allowNegative,
      maxLength: effectiveMaxLength,
      max,
      allowCidr,
    });
    emitSanitized(sanitized, e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;

    if (enterToTab && e.key === 'Enter' && !multiline && !e.shiftKey && !e.ctrlKey && !e.altKey) {
      const target = e.target as HTMLElement | null;
      const form = target?.closest('form');
      const focusables = Array.from(
        (form || document).querySelectorAll<HTMLElement>(
          'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])'
        )
      ).filter((el) => el.tabIndex !== -1 && el.offsetParent !== null);
      const idx = target ? focusables.indexOf(target) : -1;
      if (idx >= 0 && idx + 1 < focusables.length) {
        e.preventDefault();
        focusables[idx + 1].focus();
        return;
      }
    }

    // Allow control/navigation/shortcut keys
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.key.length > 1
    ) {
      return;
    }

    const ch = e.key;
    const asciiCh = toEnglishDigits(ch);

    switch (inputType) {
      case 'CharacterOnly': {
        if (/^[0-9\u06F0-\u06F9\u0660-\u0669\p{Nd}]$/u.test(ch)) {
          e.preventDefault();
        }
        break;
      }
      case 'Numeric':
      case 'Money': {
        const isMinus = allowNegative && ch === '-';
        if (!/^\d$/.test(asciiCh) && !isMinus) {
          e.preventDefault();
        }
        break;
      }
      case 'Float':
      case 'Percent': {
        const isMinus = allowNegative && inputType === 'Float' && ch === '-';
        const isDot = ch === '.' || ch === '٫';
        if (!/^\d$/.test(asciiCh) && !isDot && !isMinus) {
          e.preventDefault();
        } else if (isDot && currentValue.includes('.')) {
          e.preventDefault();
        }
        break;
      }
      case 'Date': {
        if (!/^\d$/.test(asciiCh) && ch !== '/') {
          e.preventDefault();
        }
        break;
      }
      case 'IPv4': {
        const isSlash = allowCidr && ch === '/';
        if (!/^\d$/.test(asciiCh) && ch !== '.' && ch !== '٫' && !isSlash) {
          e.preventDefault();
        }
        break;
      }
      case 'IPv6': {
        const isSlash = allowCidr && ch === '/';
        if (!/^[0-9a-fA-F]$/.test(asciiCh) && ch !== ':' && ch !== '.' && ch !== '٫' && !isSlash) {
          e.preventDefault();
        }
        break;
      }
      case 'IP': {
        const isSlash = allowCidr && ch === '/';
        if (!/^[0-9a-fA-F]$/.test(asciiCh) && ch !== '.' && ch !== '٫' && ch !== ':' && !isSlash) {
          e.preventDefault();
        }
        break;
      }
      default:
        break;
    }
  };

  const applyPastedOrDroppedText = (
    pastedText: string,
    inputEl: HTMLInputElement | HTMLTextAreaElement
  ) => {
    const start = inputEl.selectionStart ?? inputEl.value.length;
    const end = inputEl.selectionEnd ?? inputEl.value.length;
    const merged = inputEl.value.slice(0, start) + pastedText + inputEl.value.slice(end);
    const sanitized = sanitizeSmartInput(merged, inputType, {
      allowNegative,
      maxLength: effectiveMaxLength,
      max,
      allowCidr,
    });

    if (!isControlled) {
      setUncontrolledValue(sanitized);
    }
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    )?.set;
    if (nativeSetter && inputEl instanceof HTMLInputElement) {
      nativeSetter.call(inputEl, sanitized);
    } else {
      inputEl.value = sanitized;
    }
    const syntheticEvent = {
      target: inputEl,
      currentTarget: inputEl,
    } as React.ChangeEvent<HTMLInputElement>;
    onChange?.(syntheticEvent);
    onSmartChange?.(sanitized, getSmartUnformattedValue(sanitized, inputType));
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    onPaste?.(e);
    if (e.defaultPrevented || inputType === 'Normal') return;
    const inputEl = e.target as HTMLInputElement | HTMLTextAreaElement;
    if (!inputEl || typeof inputEl.value !== 'string') return;
    const pasted = e.clipboardData?.getData('text') ?? '';
    e.preventDefault();
    applyPastedOrDroppedText(pasted, inputEl);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    onDrop?.(e);
    if (e.defaultPrevented || inputType === 'Normal') return;
    const inputEl = e.target as HTMLInputElement | HTMLTextAreaElement;
    if (!inputEl || typeof inputEl.value !== 'string') return;
    const dropped = e.dataTransfer?.getData('text') ?? '';
    e.preventDefault();
    applyPastedOrDroppedText(dropped, inputEl);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const val = currentValue;
    let nextErr: string | null = null;

    if ((inputType === 'Float' || inputType === 'Percent') && val.endsWith('.')) {
      const trimmed = val.slice(0, -1);
      emitSanitized(trimmed, {
        ...e,
        target: { ...e.target, value: trimmed },
      } as unknown as React.ChangeEvent<HTMLInputElement>);
    }

    if (inputType === 'Date' && validateDateOnBlur && val.trim().length > 0) {
      const digits = toEnglishDigits(val).replace(/\D/g, '');
      if (digits.length !== 8) {
        nextErr = mt(
          'sb_smart_input_incomplete_date',
          'لطفاً تاریخ را به‌صورت ۸ رقمی وارد کنید (مثال: 14030101).',
          'Please enter an 8-digit date (e.g. 20240101).'
        );
      } else {
        const y = Number(digits.slice(0, 4));
        const m = Number(digits.slice(4, 6));
        const d = Number(digits.slice(6, 8));
        if (!isValidCalendarDate(y, m, d, isGregorianDate)) {
          nextErr = mt(
            'sb_smart_input_invalid_date',
            'تاریخ وارد شده معتبر نیست!',
            'The entered date is invalid!'
          );
        }
      }
    }

    if (
      !nextErr &&
      isIpInput &&
      validateIpOnBlur &&
      val.trim().length > 0
    ) {
      const validIp = isValidIpAddress(val, inputType as 'IP' | 'IPv4' | 'IPv6', allowCidr);
      if (!validIp) {
        if (inputType === 'IPv4') {
          nextErr = mt(
            'sb_smart_input_invalid_ipv4',
            'فرمت آدرس IPv4 معتبر نیست (مثال: 192.168.1.1).',
            'Invalid IPv4 address format (e.g. 192.168.1.1).'
          );
        } else if (inputType === 'IPv6') {
          nextErr = mt(
            'sb_smart_input_invalid_ipv6',
            'فرمت آدرس IPv6 معتبر نیست (مثال: 2001:db8::1).',
            'Invalid IPv6 address format (e.g. 2001:db8::1).'
          );
        } else {
          nextErr = mt(
            'sb_smart_input_invalid_ip',
            'فرمت آدرس IPv4 یا IPv6 معتبر نیست.',
            'Invalid IPv4 or IPv6 address format.'
          );
        }
      }
    }

    if (
      !nextErr &&
      (inputType === 'Numeric' ||
        inputType === 'Money' ||
        inputType === 'Float' ||
        inputType === 'Percent') &&
      val.trim().length > 0
    ) {
      const unformatted = Number(getSmartUnformattedValue(val, inputType));
      if (Number.isFinite(unformatted)) {
        if (min !== undefined && unformatted < min) {
          nextErr = mt(
            'sb_smart_input_min_error',
            'مقدار نمی‌تواند کمتر از {{min}} باشد.',
            'Value cannot be less than {{min}}.',
            { min }
          );
        } else if (max !== undefined && unformatted > max) {
          nextErr = mt(
            'sb_smart_input_max_error',
            'مقدار نمی‌تواند بیشتر از {{max}} باشد.',
            'Value cannot be greater than {{max}}.',
            { max }
          );
        }
      }
    }

    setInternalError(nextErr);
    onValidationError?.(nextErr);
    onBlur?.(e);
  };

  const resolvedInputMode: React.HTMLAttributes<HTMLInputElement>['inputMode'] =
    inputType === 'Numeric' || inputType === 'Money' || inputType === 'Date'
      ? 'numeric'
      : inputType === 'Float' || inputType === 'Percent'
        ? 'decimal'
        : 'text';

  const existingSlotHtmlInput =
    typeof slotProps?.htmlInput === 'object' ? slotProps.htmlInput : {};

  return (
    <TextField
      {...rest}
      multiline={multiline}
      value={currentValue}
      placeholder={defaultWatermark}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onDrop={handleDrop}
      onBlur={handleBlur}
      error={Boolean(error || internalError)}
      helperText={internalError || helperText}
      slotProps={{
        ...slotProps,
        htmlInput: {
          ...existingSlotHtmlInput,
          inputMode: resolvedInputMode,
          maxLength: effectiveMaxLength,
          dir: isNumericDirection ? 'ltr' : isRtl ? 'rtl' : 'ltr',
          style: {
            textAlign: isNumericDirection ? 'left' : isRtl ? 'right' : 'left',
            ...(isIpInput ? { fontFamily: MONO_FONT } : {}),
            ...(existingSlotHtmlInput?.style || {}),
          },
        },
      }}
      sx={sx}
    />
  );
};

export default SayyehBanSmartTextBox;
