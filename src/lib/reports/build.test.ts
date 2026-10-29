import { describe, expect, it } from "vitest";

import { analyzeDataset } from "@/lib/datasets/analyze";
import { parseFile } from "@/lib/datasets/parse";
import { runQuery } from "@/lib/query/engine";
import { buildReportWidgets } from "@/lib/reports/build";

async function load(lines: string[]) {
  const parsed = await parseFile(new File([lines.join("\n")], "d.csv"));
  return { parsed, analysis: analyzeDataset(parsed) };
}

describe("buildReportWidgets", () => {
  it("builds money KPIs with trends, a time chart and category charts", async () => {
    const rows = ["Date,Region,Category,Units,Revenue"];
    for (let i = 0; i < 60; i++) {
      const month = String((i % 3) + 1).padStart(2, "0");
      rows.push(`2026-${month}-${String((i % 27) + 1).padStart(2, "0")},${["West", "South"][i % 2]},${["A", "B", "C"][i % 3]},${i + 1},${(i + 1) * 10}`);
    }
    const { parsed, analysis } = await load(rows);
    const widgets = buildReportWidgets(analysis, parsed.columns);

    expect(widgets.map((w) => w.config.title)).toEqual([
      "Total Revenue",
      "Records",
      "Average Revenue",
      "Total Units",
      "Revenue over time",
      "Revenue by Region",
      "Revenue by Category",
      "Distribution of Revenue",
    ]);
    expect(widgets.map((w) => w.config.type).slice(4)).toEqual(["line", "bar", "donut", "histogram"]);
    expect(widgets[0].config).toMatchObject({ format: "currency", compare: { dateField: "Date" } });
    expect(widgets.map((w) => w.place)).toEqual([
      { x: 0, y: 0, w: 3, h: 3 },
      { x: 3, y: 0, w: 3, h: 3 },
      { x: 6, y: 0, w: 3, h: 3 },
      { x: 9, y: 0, w: 3, h: 3 },
      { x: 0, y: 3, w: 12, h: 7 },
      { x: 0, y: 10, w: 6, h: 7 },
      { x: 6, y: 10, w: 6, h: 7 },
      { x: 0, y: 17, w: 12, h: 7 },
    ]);

    // KPI trend: March vs February totals
    const kpi = runQuery({ columns: parsed.columns, rows: parsed.rows }, [], widgets[0].config);
    expect(kpi.kind === "single" && kpi.trend).toMatchObject({ current: "2026-03", previous: "2026-02", spark: [5900, 6100, 6300] });
  });

  it("falls back to counts for data without numbers or dates", async () => {
    const { parsed, analysis } = await load(["City,Status", "Pune,open", "Pune,closed", "Delhi,open", "Agra,open"]);
    const widgets = buildReportWidgets(analysis, parsed.columns);
    expect(widgets.map((w) => w.config.title)).toEqual(["Records", "City count", "Records by City", "Records by Status"]);
    expect(widgets.map((w) => w.config.type)).toEqual(["kpi", "kpi", "bar", "donut"]);
    expect(widgets[0].config.compare).toBeUndefined();
  });
});

describe("date filters", () => {
  it("filters by date range and month prefix", async () => {
    const { parsed } = await load(["Date,Amount", "2026-01-15,10", "2026-02-10,20", "2026-03-05,30"]);
    const table = { columns: parsed.columns, rows: parsed.rows };
    const sum = (filters: { field: string; op: "gte" | "lte" | "eq"; value: string }[]) =>
      runQuery(table, [], { ...buildReportWidgets(null, [])[0].config, measure: { field: "Amount", agg: "sum" }, filters });

    expect(sum([{ field: "Date", op: "gte", value: "2026-02-01" }])).toMatchObject({ value: 50 });
    expect(sum([{ field: "Date", op: "gte", value: "2026-01-01" }, { field: "Date", op: "lte", value: "2026-02-28" }])).toMatchObject({ value: 30 });
    expect(sum([{ field: "Date", op: "eq", value: "2026-03" }])).toMatchObject({ value: 30 });
  });
});
