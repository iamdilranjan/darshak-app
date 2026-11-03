import { bucketLabel, type QueryResult, type WidgetConfig } from "@/lib/query/engine";

export type Sheet = { headers: string[]; rows: (string | number | null)[][] };

// A chart's numbers as a plain table, ready for CSV or Excel.
export function resultToSheet(config: WidgetConfig, result: QueryResult): Sheet {
  const measure = config.title || "Value";
  const group = config.groupBy?.field ?? "Group";
  const label = (l: string) => (config.groupBy?.grain ? bucketLabel(l) : l);
  switch (result.kind) {
    case "single":
      return {
        headers: ["Measure", "Value", ...(result.trend?.change != null ? ["Change"] : [])],
        rows: [[measure, result.value, ...(result.trend?.change != null ? [result.trend.change] : [])]],
      };
    case "series": {
      const rows: Sheet["rows"] = result.points.map((p) => [label(p.label), p.value]);
      if (result.forecast?.length) {
        return {
          headers: [group, measure, "Forecast", "Low (80%)", "High (80%)"],
          rows: [
            ...rows.map((r) => [...r, null, null, null]),
            ...result.forecast.map((f) => [label(f.label), null, f.value, f.low, f.high]),
          ],
        };
      }
      return { headers: [group, measure], rows };
    }
    case "matrix":
      return {
        headers: [group, ...result.colLabels],
        rows: result.rowLabels.map((r, i) => [label(r), ...result.cells[i]]),
      };
    case "points":
      return {
        headers: ["Label", config.measure.field ?? "X", config.y?.field ?? "Y", ...(result.points.some((p) => p.size != null) ? ["Size"] : [])],
        rows: result.points.map((p) => [p.label ?? null, p.x, p.y, ...(p.size != null ? [p.size] : [])]),
      };
    case "boxes":
      return {
        headers: [group, "Min", "Q1", "Median", "Q3", "Max", "Outliers", "Count"],
        rows: result.boxes.map((b) => [b.label, b.min, b.q1, b.median, b.q3, b.max, b.outliers, b.n]),
      };
  }
}

// Text starting with = + - @ (or tab/CR) would run as a formula in Excel, so it gets a
// leading apostrophe. Numbers are left alone.
const csvCell = (v: string | number | null) => {
  if (v === null) return "";
  const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function sheetToCsv(sheet: Sheet): string {
  return [sheet.headers, ...sheet.rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export const safeFileName = (name: string) => name.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 80) || "darshak";

// Saves a table as .csv or .xlsx in the browser.
export async function downloadSheet(sheet: Sheet, name: string, format: "csv" | "xlsx") {
  let blob: Blob;
  if (format === "csv") {
    // BOM so Excel opens ₹ and other non-ASCII text correctly.
    blob = new Blob(["﻿" + sheetToCsv(sheet)], { type: "text/csv;charset=utf-8" });
  } else {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.aoa_to_sheet([sheet.headers, ...sheet.rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    const out = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    blob = new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeFileName(name)}.${format}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
