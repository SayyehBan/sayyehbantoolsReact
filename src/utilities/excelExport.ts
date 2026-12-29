import { cleanCellValue, stripHtml } from '../converters/stringExtensions';

export interface ExcelExportColumn<T = any> {
  /** Field key on row object (used when `getValue` is not provided). */
  key?: string;
  /** Column header text in the exported Excel sheet. */
  header: string;
  /** Optional custom extractor for cell text. */
  getValue?: (row: T, rowIndex: number) => string | number | boolean | null | undefined;
  /** Set false to omit this column from Excel export (default: true). */
  visible?: boolean;
  /** Set false to omit action/checkbox columns from Excel export (default: true). */
  exportable?: boolean;
}

export interface ExportRowsToExcelOptions<T = any> {
  /** ONLY the currently displayed/visible rows (e.g. current page), NOT all rows in DB. */
  rows: readonly T[];
  /** Columns to include (respects visible !== false and exportable !== false). */
  columns: readonly ExcelExportColumn<T>[];
  /** File name without or with .xls extension. */
  fileName?: string;
  /** Excel worksheet tab name. */
  sheetName?: string;
  /** Set true for RTL sheet layout (e.g. Persian/Arabic). */
  isRtl?: boolean;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeCellString(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'boolean') return raw ? '✓' : '—';
  const text = String(raw);
  const noHtml = text.includes('<') && text.includes('>') ? stripHtml(text) : text;
  return cleanCellValue(noHtml).trim();
}

/**
 * Builds SpreadsheetML 2003 XML (opens natively in Microsoft Excel with full UTF-8 Persian/99-language support and RTL layout).
 * Exports ONLY the provided visible rows (never fetches or dumps millions of DB rows).
 */
export function buildExcelXml<T = any>({
  rows,
  columns,
  sheetName = 'Sheet1',
  isRtl = true,
}: Omit<ExportRowsToExcelOptions<T>, 'fileName'>): string {
  const activeCols = columns.filter((c) => c.visible !== false && c.exportable !== false);
  const safeSheet = escapeXml((sheetName || 'Sheet1').replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Sheet1');

  const headerCells = activeCols
    .map(
      (col) =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(sanitizeCellString(col.header))}</Data></Cell>`
    )
    .join('');

  const dataRowsXml = rows
    .map((row, idx) => {
      const cells = activeCols
        .map((col) => {
          const rawVal = col.getValue
            ? col.getValue(row, idx)
            : col.key
              ? (row as Record<string, any>)?.[col.key]
              : '';
          const strVal = sanitizeCellString(rawVal);
          const isStrictNum =
            typeof rawVal === 'number' &&
            Number.isFinite(rawVal);
          const type = isStrictNum ? 'Number' : 'String';
          const valueText = isStrictNum ? String(rawVal) : escapeXml(strVal);
          return `<Cell ss:StyleID="Body"><Data ss:Type="${type}">${valueText}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Tahoma" ss:Size="10"/>
  </Style>
  <Style ss:ID="Header">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Font ss:FontName="Tahoma" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E3A8A" ss:Pattern="Solid"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
  </Style>
  <Style ss:ID="Body">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Font ss:FontName="Tahoma" ss:Size="10"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
  </Style>
 </Styles>
 <Worksheet ss:Name="${safeSheet}"${isRtl ? ' ss:RightToLeft="1"' : ''}>
  <Table>
   <Row ss:Height="26">${headerCells}</Row>
   ${dataRowsXml}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   ${isRtl ? '<DisplayRightToLeft/>' : ''}
  </WorksheetOptions>
 </Worksheet>
</Workbook>`;
}

/**
 * Triggers a browser download of an Excel file containing ONLY the displayed rows.
 */
export function exportRowsToExcel<T = any>(options: ExportRowsToExcelOptions<T>): boolean {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
  if (!options.rows || options.rows.length === 0) return false;

  const xml = buildExcelXml(options);
  const blob = new Blob(['\uFEFF', xml], {
    type: 'application/vnd.ms-excel;charset=utf-8',
  });

  const baseName = (options.fileName || 'export').replace(/\.xlsx?$/i, '');
  const fullName = `${baseName}.xls`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fullName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}
