import { describe, expect, it } from "vitest";

import type { ColumnInfo } from "@/lib/datasets/parse";
import { runQuery, type Table, type WidgetConfig } from "@/lib/query/engine";

const col = (name: string, type: ColumnInfo["type"]): ColumnInfo => ({ name, type, nullCount: 0, uniqueCount: 0, sample: [] });

const table: Table = {
  columns: [col("Date", "date"), col("Region", "text"), col("Revenue", "number")],
  rows: [
    ["2025-03-10", "West", 100],
    ["2026-02-10", "West", 300],
    ["2026-03-05", "West", 400],
    ["2026-03-20", "East", 600],
    ["2026-02-25", "East", 50],
  ],
};

const kpi = (extra: Partial<WidgetConfig> = {}): WidgetConfig => ({
  type: "kpi",
  title: "Revenue",
  measure: { field: "Revenue", agg: "sum" },
  groupBy: null,
  filters: [],
  sort: "value-desc",
  limit: 10,
  color: 1,
  format: "number",
  compare: { dateField: "Date" },
  ...extra,
});

const trendOf = (config: WidgetConfig) => {
  const r = runQuery(table, [], config);
  if (r.kind !== "single") throw new Error("expected a single value");
  return r.trend!;
};

describe("KPI comparisons", () => {
  it("compares the latest month with the month before by default", () => {
    const t = trendOf(kpi());
    expect([t.current, t.previous]).toEqual(["2026-03", "2026-02"]);
    expect(t.change).toBeCloseTo((1000 - 350) / 350);
  });

  it("compares with the same month last year", () => {
    const t = trendOf(kpi({ compare: { dateField: "Date", mode: "last-year-month" } }));
    expect([t.current, t.previous]).toEqual(["2026-03", "2025-03"]);
    expect(t.change).toBeCloseTo((1000 - 100) / 100);
  });

  it("names the month it couldn't compare with when last year's data is missing", () => {
    const t = trendOf(
      kpi({ filters: [{ field: "Date", op: "gte", value: "2026-01-01" }], compare: { dateField: "Date", mode: "last-year-month" } }),
    );
    expect([t.change, t.previous, t.missing]).toEqual([null, null, "2025-03"]);
  });

  it("compares a date range with the period just before it, ignoring the range filter", () => {
    const config = kpi({
      filters: [
        { field: "Date", op: "gte", value: "2026-03-01" },
        { field: "Date", op: "lte", value: "2026-03-31" },
      ],
      compare: { dateField: "Date", mode: "prev-period", range: { from: "2026-03-01", to: "2026-03-31" } },
    });
    const t = trendOf(config);
    // 31 days before 1 Mar 2026 = 29 Jan – 28 Feb: 300 + 50
    expect(t.change).toBeCloseTo((1000 - 350) / 350);
    expect(t.labels?.previous).toContain("29 Jan");
  });

  it("keeps other filters on the comparison period", () => {
    const config = kpi({
      filters: [
        { field: "Region", op: "eq", value: "West" },
        { field: "Date", op: "gte", value: "2026-03-01" },
        { field: "Date", op: "lte", value: "2026-03-31" },
      ],
      compare: { dateField: "Date", mode: "last-year-period", range: { from: "2026-03-01", to: "2026-03-31" } },
    });
    const t = trendOf(config);
    expect(t.change).toBeCloseTo((400 - 100) / 100);
  });
});
