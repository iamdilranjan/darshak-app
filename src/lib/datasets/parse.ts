// Browser-side parsing of uploaded files into a header + rows table,
// plus per-column type detection and a small preview for the UI.

export const MAX_FILE_SIZE = 25 * 1024 * 1024;
export const ACCEPTED_TYPES = ["csv", "xlsx", "xls", "json"] as const;
export type FileType = (typeof ACCEPTED_TYPES)[number];

export type ColumnType = "integer" | "number" | "boolean" | "date" | "text";
export type Cell = string | number | boolean | null;

export type ColumnInfo = {
  name: string;
  type: ColumnType;
  nullCount: number;
  uniqueCount: number;
  sample: string[];
};

export type ParsedDataset = {
  rowCount: number;
  columns: ColumnInfo[];
  preview: Cell[][];
  // All rows, kept in memory for analysis only — never stored in the database.
  rows: Cell[][];
};

const PREVIEW_ROWS = 100;
const MAX_COLUMNS = 500;

// Re-applies column types the user confirmed (Data check) after a fresh parse,
// which would otherwise re-detect them.
export function applyColumnTypes<T extends { columns: ColumnInfo[] }>(
  parsed: T,
  saved: Pick<ColumnInfo, "name" | "type">[] | undefined,
): T {
  if (!saved?.length) return parsed;
  const types = new Map(saved.map((c) => [c.name, c.type]));
  return { ...parsed, columns: parsed.columns.map((c) => ({ ...c, type: types.get(c.name) ?? c.type })) };
}

export function fileTypeOf(fileName: string): FileType | null {
  const ext = fileName.split(".").pop()?.toLowerCase();
  return (ACCEPTED_TYPES as readonly string[]).includes(ext ?? "") ? (ext as FileType) : null;
}

export async function parseFile(file: File): Promise<ParsedDataset> {
  const type = fileTypeOf(file.name);
  if (!type) throw new Error("Unsupported file type. Use CSV, Excel or JSON.");
  if (file.size > MAX_FILE_SIZE) throw new Error("File is larger than 25 MB.");

  const table = type === "csv" ? await readCsv(file) : type === "json" ? await readJson(file) : await readExcel(file);
  return summarize(table);
}

type RawTable = { headers: string[]; rows: unknown[][] };

async function readCsv(file: File): Promise<RawTable> {
  const Papa = (await import("papaparse")).default;
  const { data } = Papa.parse<string[]>(await file.text(), { skipEmptyLines: "greedy" });
  const [headers = [], ...rows] = data;
  return { headers, rows };
}

const EXCEL_ROW_LIMIT = 500_000;

async function readExcel(file: File): Promise<RawTable> {
  const XLSX = await import("xlsx");
  // Only the first sheet, and at most EXCEL_ROW_LIMIT rows: a small .xlsx can unpack into
  // millions of cells and run the server out of memory.
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true, sheets: 0, sheetRows: EXCEL_ROW_LIMIT + 1, dense: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) throw new Error("The workbook has no sheets.");
  const data = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: null, blankrows: false });
  const [headers = [], ...rows] = data;
  return { headers: headers.map((h) => (h == null ? "" : String(h))), rows };
}

async function readJson(file: File): Promise<RawTable> {
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error("This file isn't valid JSON.");
  }
  // Accept an array of objects, or an object wrapping one (e.g. { "data": [...] }).
  if (!Array.isArray(data) && data && typeof data === "object") {
    data = Object.values(data).find(Array.isArray);
  }
  if (!Array.isArray(data) || !data.every((r) => r && typeof r === "object" && !Array.isArray(r))) {
    throw new Error("JSON must be an array of objects, like [{ \"name\": \"A\", \"sales\": 10 }].");
  }
  const records = data as Record<string, unknown>[];
  const headers = [...new Set(records.flatMap((r) => Object.keys(r)))];
  return { headers, rows: records.map((r) => headers.map((h) => r[h])) };
}

// Many sheets start with a title ("Monthly report") or blank rows before the real
// header. Use the first of the top rows that fills at least half the columns.
function findHeader({ headers, rows }: RawTable): RawTable {
  const all = [headers, ...rows];
  const filled = (row: unknown[]) => row.filter((v) => v !== null && v !== undefined && String(v).trim() !== "").length;
  const width = Math.max(...all.slice(0, 50).map(filled));
  const at = all.slice(0, 10).findIndex((row) => filled(row) >= Math.max(2, Math.ceil(width / 2)));
  if (at <= 0) return { headers, rows };
  return { headers: all[at].map((h) => (h == null ? "" : String(h))), rows: all.slice(at + 1) };
}

function summarize(raw: RawTable): ParsedDataset {
  const { headers, rows } = findHeader(raw);
  const width = Math.max(headers.length, ...rows.slice(0, 1000).map((r) => r.length));
  if (width === 0 || rows.length === 0) throw new Error("The file has no data rows.");
  if (width > MAX_COLUMNS) throw new Error(`Too many columns (max ${MAX_COLUMNS}).`);

  const names = uniqueNames(Array.from({ length: width }, (_, i) => String(headers[i] ?? "").trim()));
  const cells = rows.map((row) => names.map((_, i) => normalize(row[i])));

  const columns = names.map((name, i) => describeColumn(name, cells.map((row) => row[i])));
  return { rowCount: cells.length, columns, preview: cells.slice(0, PREVIEW_ROWS), rows: cells };
}

function uniqueNames(raw: string[]): string[] {
  const seen = new Map<string, number>();
  return raw.map((name, i) => {
    const base = name || `column_${i + 1}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}_${n + 1}`;
  });
}

function normalize(value: unknown): Cell {
  if (value == null) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value;
  if (typeof value === "object") return JSON.stringify(value);
  const text = String(value).trim();
  return text === "" ? null : text;
}

const INTEGER = /^[-+]?\d+$/;
const NUMBER = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?%?$/;
// Thousands separators in Western (1,234,567) or Indian (12,34,567) style.
const GROUPED = /^[-+]?\d{1,3}(,\d{2})*(,\d{3})?(\.\d+)?%?$|^[-+]?\d{1,3}(,\d{3})+(\.\d+)?%?$/;

// Strips currency symbols/codes and thousands separators so "₹1,23,000.00" reads as 123000.00.
export function plainNumber(text: string): string | null {
  // The sign may come before the symbol: "-₹25,000.00".
  let t = text
    .trim()
    .replace(/^([-+]?)\s*(₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*/i, "$1")
    .replace(/\s*(₹|inr|usd|eur|gbp)$/i, "");
  if (/^\(.*\)$/.test(t)) t = `-${t.slice(1, -1)}`; // accounting negatives: (250) → -250
  const body = t.replace(/^[-+]/, "");
  if (body.includes(",") && !GROUPED.test(body)) return null;
  t = t.replace(/,/g, "");
  return NUMBER.test(t) ? t : null;
}
const BOOLEAN = /^(true|false|yes|no)$/i;
const DATE = /^\d{4}-\d{1,2}-\d{1,2}([ T]\d{1,2}:\d{2}(:\d{2})?.*)?$|^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/;

function describeColumn(name: string, values: Cell[]): ColumnInfo {
  const present = values.filter((v): v is Exclude<Cell, null> => v !== null);
  const strings = present.map(String);

  return {
    name,
    type: inferType(present),
    nullCount: values.length - present.length,
    uniqueCount: new Set(strings).size,
    sample: [...new Set(strings)].slice(0, 5),
  };
}

// A type wins if at least 95% of non-empty values match it.
function inferType(values: Exclude<Cell, null>[]): ColumnType {
  if (values.length === 0) return "text";
  const sample = values.length > 10000 ? values.slice(0, 10000) : values;
  const share = (test: (v: Exclude<Cell, null>) => boolean) => sample.filter(test).length / sample.length;

  if (share((v) => typeof v === "boolean" || (typeof v === "string" && BOOLEAN.test(v))) >= 0.95) return "boolean";
  const plain = (v: Exclude<Cell, null>) => (typeof v === "string" ? plainNumber(v) : null);
  if (share((v) => (typeof v === "number" && Number.isInteger(v)) || (typeof v === "string" && INTEGER.test(plain(v) ?? "x"))) >= 0.95)
    return "integer";
  if (share((v) => typeof v === "number" || (typeof v === "string" && plain(v) !== null)) >= 0.95)
    return "number";
  // ISO-style dates must actually parse; d/m/y and m/d/y are accepted by shape.
  const isDate = (v: string) => DATE.test(v) && (!/^\d{4}/.test(v) || !Number.isNaN(Date.parse(v)));
  if (share((v) => typeof v === "string" && isDate(v)) >= 0.95) return "date";
  return "text";
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
