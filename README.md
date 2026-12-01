# @sayyehban/sayyehbantools

[![npm version](https://img.shields.io/npm/v/@sayyehban/sayyehbantools.svg)](https://www.npmjs.com/package/@sayyehban/sayyehbantools)
[![license](https://img.shields.io/npm/l/@sayyehban/sayyehbantools.svg)](./LICENSE)

A comprehensive React 18/19 & TypeScript utility suite featuring:
- **Shahanshahi (Imperial Iranian) & Multi-Locale Date/Time Engine** (99 languages & country timezones)
- **Animated CRUD UI Components** (Animated Clear, Gather & Fly-to-Table Save, Lift + Strikethrough Edit, Paper-Shredder Delete, Expandable Search)
- **Ported SayehBanTools Utilities** (10 & 20-digit National Code, Legal National ID, SayyehBan Code, Persian Number-to-Words, IPv4, Calculator, String/Digit Normalizer, SQL Cleaner, Pager, Hierarchy Validator, Password Security)
- **Shared MUI Theme, i18n Language Switcher, Translation Dialog & RTK Query Helpers** via optional subpaths (`/mui` and `/redux`).

---

## Table of Contents

- [Installation](#installation)
- [Subpath Exports](#subpath-exports)
- [Shahanshahi & Country-Locale Date/Time](#shahanshahi--country-locale-datetime)
- [Animated CRUD Components](#animated-crud-components)
- [Utilities Ported from SayehBanTools](#utilities-ported-from-sayehbantools)
- [React Hooks](#react-hooks)
- [MUI Subpath (`@sayyehban/sayyehbantools/mui`)](#mui-subpath-sayyehbansayyehbantoolsmui)
- [Redux / RTK Query Subpath (`@sayyehban/sayyehbantools/redux`)](#redux--rtk-query-subpath-sayyehbansayyehbantoolsredux)
- [Online Diagnostics & Error/Warning Tracking](#online-diagnostics--errorwarning-tracking)

---

## Installation

```bash
npm install @sayyehban/sayyehbantools
```

- **Core entry (`@sayyehban/sayyehbantools`)** requires only `react >= 18` and `react-dom >= 18` — no MUI or Redux required.
- **`@sayyehban/sayyehbantools/mui`** uses optional peer dependencies (`@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`, `stylis`, `stylis-plugin-rtl`, `react-i18next`, `react-router-dom`, `react-toastify`, `react-country-flag`, `formik`).
- **`@sayyehban/sayyehbantools/redux`** uses optional peer dependency `@reduxjs/toolkit`.

---

## Subpath Exports

| Import Path | Contents |
|---|---|
| `@sayyehban/sayyehbantools` | Date/Time engine, Language metadata (99 languages), Converters, Validators, Generators, Calculator, Hooks, Animated CRUD components, `Search`, `createVersionManager` |
| `@sayyehban/sayyehbantools/mui` | Theme presets & RTL/LTR Emotion caches, `SayyehBanThemeProvider`, `ThemeCustomizerPopover`, `LanguageSwitcher`, `LanguageInitializer`, `SharedEntityTranslationsDialog`, `SayyehBanLogo`, `BrandLoader`, `ErrorPage`, `AuthGuard`, Toast helpers |
| `@sayyehban/sayyehbantools/redux` | `createDynamicBaseQuery`, `createAuthSlice` |

---

## Shahanshahi & Country-Locale Date/Time

When language is Persian (`fa` / `fa-IR`), dates automatically use the **Shahanshahi (Imperial Iranian)** calendar (`Jalali + 1180`) and **Iran timezone (`Asia/Tehran`)** with Persian numerals. For any other language, dates and times format using that country's native locale, calendar, and timezone.

```ts
import {
  formatDateTime,
  formatDate,
  formatTime,
  getLocalizedYear,
  miladiToShahanshahi,
  shahanshahiToMiladi,
  miladiToShamsi,
  shamsiToMiladi,
  getPersianOccasion,
} from '@sayyehban/sayyehbantools';

const now = new Date('2026-11-30T03:06:13Z');

formatDateTime(now, 'fa');   // "۲۵۸۵/۰۹/۰۹ ۰۶:۳۶:۱۳" (Shahanshahi + Asia/Tehran)
formatDate(now, 'fa');       // "۲۵۸۵/۰۹/۰۹"
formatTime(now, 'fa');       // "۰۶:۳۶:۱۳"
getLocalizedYear('fa', now); // "۲۵۸۵"

formatDateTime(now, 'en');   // US English date & time (America/New_York)
formatDateTime(now, 'ar');   // Arabic Hijri calendar & time (Asia/Riyadh)
formatDateTime(now, 'th');   // Thai Buddhist calendar & time (Asia/Bangkok)
formatDateTime(now, 'ja');   // Japanese locale & time (Asia/Tokyo)

// Custom Shahanshahi format types (1..5):
miladiToShahanshahi(now, { formatType: 1 }); // "۲۵۸۵/۰۹/۰۹"
miladiToShahanshahi(now, { formatType: 2 }); // "۲۵۸۵/آذر/۰۹"
miladiToShahanshahi(now, { formatType: 4 }); // "۲۵۸۵/آذر/مه شید - دوشنبه"

// Convert back to Gregorian Date:
const gregorian = shahanshahiToMiladi('۲۵۸۵/۰۹/۰۹');

// Persian calendar occasions (GhahShomar):
getPersianOccasion(shahanshahiToMiladi('2585/01/01')); // "سال نو"
```

---

## Animated CRUD Components

Zero-dependency animated React components (keyframes are auto-injected once into `<head>`):

### 1. All-in-One `AnimatedCrudWorkspace`

Combines all four animations + search + Shahanshahi/locale timestamps out of the box:
- **New (جدید):** Luminous sweep animation clears all form fields.
- **Save (ذخیره):** Form inputs gather together and transfer a new record into the table with a landing flash.
- **Edit (ویرایش):** Selected row lifts from the table; on save, old values get an animated strikethrough and new values pop in smoothly.
- **Delete (حذف):** Record feeds through a 14-strip **Paper Shredder** animation and collapses out of the table.

```tsx
import { AnimatedCrudWorkspace } from '@sayyehban/sayyehbantools';

export function UsersBoard() {
  return (
    <AnimatedCrudWorkspace
      title="مدیریت رکوردها"
      languageCode="fa"
      columns={[
        { key: 'name', label: 'نام', required: true },
        { key: 'role', label: 'نقش' },
      ]}
      initialRows={[
        { id: 1, name: 'سایه‌بان', role: 'مدیر سیستم', createdAt: new Date().toISOString() },
      ]}
    />
  );
}
```

### 2. Composable Animation Primitives (for Custom / MUI Tables & Forms)

```tsx
import {
  AnimatedClearField,
  AnimatedSaveTransfer,
  StrikeReplaceValue,
  PaperShredder,
  PaperShredderTableRow,
  Search,
} from '@sayyehban/sayyehbantools';

// Wrap any input to play the sweep-clear effect when `clearTick` increments:
<AnimatedClearField clearTrigger={clearTick}>
  <input value={name} onChange={(e) => setName(e.target.value)} />
</AnimatedClearField>

// Wrap a form to play the gather & fly-to-table effect when `saveTick` increments:
<AnimatedSaveTransfer saveTrigger={saveTick} transferLabel="انتقال به جدول...">
  <form onSubmit={handleSubmit}>...</form>
</AnimatedSaveTransfer>

// Show animated strikethrough on old value -> pop in new value:
<StrikeReplaceValue value={row.title} previousValue={prevRow?.title} />

// Wrap any table row (<tr>) for edit-lift, new-row-land, and paper-shredder delete:
<PaperShredderTableRow
  shredding={isDeleting}
  isEditing={isEditing}
  isNew={isJustAdded}
  colSpan={6}
  shredLabel={row.title}
  onShredComplete={() => finalizeDelete(row.id)}
>
  <td>...</td>
</PaperShredderTableRow>

// Wrap any card or div with the Paper Shredder effect:
<PaperShredder shredding={isDeleting} onComplete={() => finalizeDelete(item.id)}>
  <div>Card content</div>
</PaperShredder>

// Expandable animated Search input:
<Search placeholder="جستجو..." onChange={setQuery} />
```

---

## Utilities Ported from SayehBanTools

### Supported Languages (99 Languages)

```ts
import {
  SUPPORTED_LANGUAGES,
  findLanguage,
  isSupportedLanguage,
  getLanguageDirection,
} from '@sayyehban/sayyehbantools';

findLanguage('fa-IR');        // { id: 1, code: 'fa', regionCode: 'fa-IR', nativeName: 'پارسی', isRtl: true, ... }
getLanguageDirection('fa');   // 'rtl'
getLanguageDirection('en');   // 'ltr'
```

### String, Digit, Number-to-Words & IP Converters

```ts
import {
  normalizeByLanguage,
  toEnglishDigits,
  toNativeDigits,
  en2Fa,
  fa2En,
  toNumeric,
  toCurrency,
  stripHtml,
  cleanForSql,
  numberToPersianWords,
  formatNumberWithCommas,
  ipToNumber,
  numberToIPAddress,
  isValidIPAddress,
} from '@sayyehban/sayyehbantools';

normalizeByLanguage('علي كافي 123', 'fa', true); // "علی کافی ۱۲۳"
toEnglishDigits('۱۲۳۴');                         // "1234"
numberToPersianWords(1250000);                   // "یک میلیون و دویست و پنجاه هزار"
formatNumberWithCommas(1250000);                 // "1,250,000"
ipToNumber('192.168.0.1');                       // 3232235521
numberToIPAddress(3232235521);                   // "192.168.0.1"
```

### National Code (10 & 20-Digit), Legal ID, SayyehBan Code & Calculator

```ts
import {
  isValidNationalCode,
  generateRandomNationalCode,
  generateRoundNationalCode,
  generateRandomNationalCode20,
  convertNationalCodeTo20,
  convertNationalCodeTo10,
  formatNationalCode,
  isValidLegalNationalID,
  isValidSayyehBanCode,
  generateRandomSayyehBanCode,
  generateUniqueNumber,
  generate16ValueRandom,
  Calculator,
} from '@sayyehban/sayyehbantools';

const nc10 = generateRandomNationalCode('001');
isValidNationalCode(nc10);             // true
const nc20 = convertNationalCodeTo20(nc10);
convertNationalCodeTo10(nc20);         // nc10
formatNationalCode(nc10);              // "001-XXXXXX-X"

Calculator.discount(1000, 15);         // 850
Calculator.taxation(1000, 9);          // 1090
```

### Pagination, Hierarchy, Document Numbers, Password Hash & Version Cache

```ts
import {
  createPager,
  paginateArray,
  isValidHierarchyPath,
  getDocumentNumberPrefix,
  computeSha256Hex,
  isWeakPassword,
  createVersionManager,
} from '@sayyehban/sayyehbantools';

createPager(95, 3, 10, 5);                 // { totalPages: 10, pages: [1, 2, 3, 4, 5], ... }
isValidHierarchyPath('/1/23/');            // true
getDocumentNumberPrefix(2);                // "258509" (Shahanshahi YYYYMM)
await isWeakPassword('123456');            // true
```

---

## React Hooks

```tsx
import {
  useDebounce,
  useLocalStorage,
  useLocalizedDateTime,
  useLiveClock,
  useDocumentDirection,
} from '@sayyehban/sayyehbantools';

const debouncedSearch = useDebounce(search, 300);
const [token, setToken] = useLocalStorage('auth_token', '');
const { dateTime, date, time } = useLocalizedDateTime(isoString, 'fa');
const live = useLiveClock('fa', 1000); // Live Shahanshahi + Iran clock
const dir = useDocumentDirection('fa'); // Sets document.documentElement.dir = 'rtl'
```

---

## MUI Subpath (`@sayyehban/sayyehbantools/mui`)

Shared Material UI + Emotion RTL/LTR + i18n + Toast components:

```tsx
import { CacheProvider } from '@emotion/react';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import {
  SayyehBanThemeProvider,
  useThemeContext,
  createAppTheme,
  cacheRtl,
  cacheLtr,
  THEME_PRESETS,
  MONO_FONT,
  SayyehBanLogo,
  BrandLoader,
  ErrorPage,
  AuthGuard,
  LanguageSwitcher,
  LanguageInitializer,
  ThemeCustomizerPopover,
  SharedEntityTranslationsDialog,
  resolveLanguagesList,
  successMessage,
  warningMessage,
  errorMessage,
  useIsMobile_sm,
} from '@sayyehban/sayyehbantools/mui';
```

---

## Redux / RTK Query Subpath (`@sayyehban/sayyehbantools/redux`)

```ts
import { createDynamicBaseQuery, createAuthSlice } from '@sayyehban/sayyehbantools/redux';

export const baseQuery = createDynamicBaseQuery({
  getBaseUrl: () => 'http://localhost:8095',
  tokenStorageKey: 'sb_token',
});

const authSlice = createAuthSlice({
  authEnabled: false,
  tokenStorageKey: 'sb_token',
  userStorageKey: 'sb_user',
});
```

---

## Online Diagnostics & Error/Warning Tracking

Equivalent to `SayehBanTools.Infrastructure.Diagnostics` in .NET, `@sayyehban/sayyehbantools` provides live batched error, warning, HTTP failure, slow-request, and console/promise/render error reporting to `API_Diagnostics` via SignalR (with automatic HTTP fallback through `APIGateway`), plus automatic origin detection (`Package` vs `HostProject`).

```tsx
import * as signalR from '@microsoft/signalr';
import {
  DiagnosticsProvider,
  DiagnosticsErrorBoundary,
  useDiagnostics,
} from '@sayyehban/sayyehbantools';

export function AppShell() {
  return (
    <DiagnosticsProvider
      options={{
        serviceName: 'react-api-gateway',
        applicationName: 'react-api-gateway',
        errorCodePrefix: 'GWUI',
        gatewayBaseUrl: () => 'http://localhost:8095',
        diagnosticsRoutePrefix: 'diagnostics',
        signalR,
      }}
    >
      <DiagnosticsErrorBoundary>
        <App />
      </DiagnosticsErrorBoundary>
    </DiagnosticsProvider>
  );
}
```

You can also log manually via `useDiagnostics()` or `getSayehBanDiagnostics()`:

```ts
const diagnostics = useDiagnostics();
diagnostics?.captureWarning('Slow configuration sync', { moduleName: 'RoutesPage' });
diagnostics?.captureException(err, { moduleName: 'ServicesForm' });
```

---

## License

MIT © [SayehBan](https://github.com/SayyehBan/sayyehbantoolsReact)
