import { describe, expect, it } from "vitest";

import type { ColumnInfo } from "@/lib/datasets/parse";
import { bucketLabel, defaultConfig, paretoPoints, runQuery, waterfallSteps, type Table } from "@/lib/query/engine";
import { compileFormula } from "@/lib/query/formula";

const col = (name: string, type: ColumnInfo["type"]): ColumnInfo => ({ name, type, nullCount: 0, uniqueCount: 0, sample: [] });

const table: Table = {
  columns: [col("Date", "date"), col("Region", "text"), col("Revenue", "number"), col("Cost", "number")],
  rows: [
    ["2026-01-05", "West", "1,000", 600],
    ["2026-01-20", "South", 500, 300],
    ["2026-02-03", "West", 2000, 1500],
    ["2026-04-11", "East", 800, null],
    ["2026-04-12", "West", null, 100],
  ],
};

describe("compileFormula", () => {
  it("respects precedence, parentheses and unary minus", () => {
    const f = compileFormula("([A] - [B]) / [A] * 100 + -1");
    expect(f.refs).toEqual(["A", "B"]);
    expect(f.evaluate((c) => (c === "A" ? 200 : 50))).toBe(74);
  });

  it("returns null for missing values and division by zero", () => {
    expect(compileFormula("[A] + 1").evaluate(() => null)).toBeNull();
    expect(compileFormula("[A] / 0").evaluate(() => 5)).toBeNull();
  });

  it("handles column names with spaces and symbols", () => {
    expect(compileFormula("[Unit Price (₹)] * 2").refs).toEqual(["Unit Price (₹)"]);
  });

  it("rejects unsafe or invalid input with readable errors", () => {
    expect(() => compileFormula("alert(1)")).toThrow("Unexpected");
    expect(() => compileFormula("[A] +")).toThrow("ends too early");
    expect(() => compileFormula("([A]")).toThrow("Missing closing");
    expect(() => compileFormula("[A] - [Nope]", ["A"])).toThrow("Unknown column: Nope");
  });
});

describe("runQuery", () => {
  it("sums a measure per category, sorted and limited", () => {
    const r = runQuery(table, [], defaultConfig({ measure: { field: "Revenue", agg: "sum" }, groupBy: { field: "Region" }, limit: 2 }));
    expect(r).toEqual({
      kind: "series",
      rows: 5,
      points: [
        { label: "West", value: 3000 },
        { label: "East", value: 800 },
      ],
    });
  });

  it("buckets dates by month in time order", () => {
    const r = runQuery(table, [], defaultConfig({ type: "line", measure: { field: "Revenue", agg: "sum" }, groupBy: { field: "Date", grain: "month" } }));
    expect(r.kind === "series" && r.points).toEqual([
      { label: "2026-01", value: 1500 },
      { label: "2026-02", value: 2000 },
      { label: "2026-04", value: 800 },
    ]);
  });

  it("computes a KPI with filters", () => {
    const r = runQuery(
      table,
      [],
      defaultConfig({ type: "kpi", measure: { field: "Revenue", agg: "avg" }, filters: [{ field: "Region", op: "eq", value: "west" }] }),
    );
    expect(r).toEqual({ kind: "single", value: 1500, rows: 3 });
  });

  it("uses custom metrics as calculated columns", () => {
    const metrics = [{ name: "Profit", formula: "[Revenue] - [Cost]", format: "currency" as const }];
    const r = runQuery(table, metrics, defaultConfig({ type: "kpi", measure: { field: "Profit", agg: "sum" } }));
    // Rows with a missing Revenue or Cost are skipped: 400 + 200 + 500
    expect(r).toMatchObject({ kind: "single", value: 1100 });

    const filtered = runQuery(
      table,
      metrics,
      defaultConfig({ type: "kpi", measure: { field: null, agg: "count" }, filters: [{ field: "Profit", op: "gt", value: "300" }] }),
    );
    expect(filtered).toMatchObject({ value: 2 });
  });

  it("counts rows and distinct values", () => {
    expect(runQuery(table, [], defaultConfig({ type: "kpi" }))).toMatchObject({ value: 5 });
    expect(runQuery(table, [], defaultConfig({ type: "kpi", measure: { field: "Region", agg: "distinct" } }))).toMatchObject({ value: 3 });
  });
});

describe("bucketLabel", () => {
  it("formats bucket keys", () => {
    expect(bucketLabel("2026-03")).toBe("Mar 2026");
    expect(bucketLabel("2026-Q1")).toBe("Q1 2026");
    expect(bucketLabel("2026-W05")).toBe("Wk 5, 2026");
    expect(bucketLabel("West")).toBe("West");
  });
});

describe("new chart shapes", () => {
  const nums: Table = {
    columns: [col("Amount", "number")],
    rows: [[0], [5], [9], [10], [20]],
  };

  it("bins a number column into ordered equal-width ranges, keeping empty ones", () => {
    const r = runQuery(nums, [], defaultConfig({ type: "histogram", measure: { field: null, agg: "count" }, groupBy: { field: "Amount", bins: 4 } }));
    expect(r.kind === "series" && r.points).toEqual([
      { label: "0–5", value: 1 },
      { label: "5–10", value: 2 },
      { label: "10–15", value: 1 },
      { label: "15–20", value: 1 },
    ]);
  });

  it("builds waterfall steps for categories (with total) and for time (changes)", () => {
    const pts = [
      { label: "A", value: 10 },
      { label: "B", value: -4 },
    ];
    expect(waterfallSteps(pts, false)).toEqual([
      { label: "A", start: 0, end: 10, delta: 10, kind: "up" },
      { label: "B", start: 10, end: 6, delta: -4, kind: "down" },
      { label: "Total", start: 0, end: 6, delta: 6, kind: "total" },
    ]);
    expect(waterfallSteps([{ label: "Jan", value: 10 }, { label: "Feb", value: 7 }], true)[1]).toEqual({
      label: "Feb",
      start: 10,
      end: 7,
      delta: -3,
      kind: "down",
    });
  });

  it("sorts pareto points and adds the running share", () => {
    expect(paretoPoints([{ label: "x", value: 1 }, { label: "y", value: 3 }]).map((p) => [p.label, p.cumulative])).toEqual([
      ["y", 0.75],
      ["x", 1],
    ]);
  });
});

describe("two-dimension charts", () => {
  const sales: Table = {
    columns: [col("Region", "text"), col("Channel", "text"), col("Units", "number"), col("Revenue", "number")],
    rows: [
      ["West", "Online", 1, 100],
      ["West", "Store", 2, 300],
      ["South", "Online", 3, 200],
      ["South", "Online", 4, 250],
      ["East", "Store", 5, 50],
    ],
  };
  const rev = { field: "Revenue", agg: "sum" as const };

  it("builds a group × split matrix with gaps as null", () => {
    const r = runQuery(sales, [], defaultConfig({ type: "stacked", measure: rev, groupBy: { field: "Region" }, series: { field: "Channel" } }));
    expect(r).toEqual({
      kind: "matrix",
      rowLabels: ["South", "West", "East"],
      colLabels: ["Online", "Store"],
      cells: [
        [450, null],
        [100, 300],
        [null, 50],
      ],
      rows: 5,
    });
  });

  it("returns one dot per row for scatter", () => {
    const r = runQuery(sales, [], defaultConfig({ type: "scatter", measure: { field: "Units", agg: "sum" }, y: { field: "Revenue", agg: "sum" } }));
    expect(r).toMatchObject({ kind: "points", sampled: false });
    expect(r.kind === "points" && r.points[0]).toEqual({ x: 1, y: 100 });
  });

  it("aggregates bubbles per group with row-count size", () => {
    const r = runQuery(sales, [], defaultConfig({ type: "bubble", measure: rev, y: { field: "Units", agg: "avg" }, groupBy: { field: "Region" } }));
    expect(r.kind === "points" && r.points.find((p) => p.label === "South")).toEqual({ label: "South", x: 450, y: 3.5, size: 2 });
  });

  it("computes box-plot stats per group, sorted by median", () => {
    const r = runQuery(sales, [], defaultConfig({ type: "box", measure: { field: "Revenue", agg: "sum" }, groupBy: { field: "Region" } }));
    expect(r.kind === "boxes" && r.boxes.map((b) => [b.label, b.median, b.n])).toEqual([
      ["South", 225, 2],
      ["West", 200, 2],
      ["East", 50, 1],
    ]);
  });
});
