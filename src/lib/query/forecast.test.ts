import { describe, expect, it } from "vitest";

import type { ColumnInfo } from "@/lib/datasets/parse";
import { defaultConfig, runQuery } from "@/lib/query/engine";
import { forecastSeries, nextBucket } from "@/lib/query/forecast";

const months = (values: number[]) => values.map((value, i) => ({ label: `2026-${String(i + 1).padStart(2, "0")}`, value }));

describe("forecastSeries", () => {
  it("extends a perfect trend exactly, with a zero-width range", () => {
    const f = forecastSeries(months([10, 20, 30, 40]), 2, "month")!;
    expect(f.map((p) => [p.label, Math.round(p.value), Math.round(p.low), Math.round(p.high)])).toEqual([
      ["2026-05", 50, 50, 50],
      ["2026-06", 60, 60, 60],
    ]);
  });

  it("widens the range further ahead when history is noisy", () => {
    const f = forecastSeries(months([10, 30, 15, 35, 20, 40]), 3, "month")!;
    const widths = f.map((p) => p.high - p.low);
    expect(widths[0]).toBeGreaterThan(0);
    expect(widths[2]).toBeGreaterThan(widths[0]);
    expect(f.every((p) => p.low <= p.value && p.value <= p.high)).toBe(true);
  });

  it("never goes below zero for non-negative data, and needs enough history", () => {
    const f = forecastSeries(months([40, 30, 20, 10]), 3, "month")!;
    expect(f.map((p) => p.value)).toEqual([0, 0, 0]);
    expect(forecastSeries(months([1, 2, 3]), 3, "month")).toBeNull();
  });
});

describe("nextBucket", () => {
  it("steps every grain, crossing year boundaries", () => {
    expect(nextBucket("2026-11", "month", 3)).toBe("2027-02");
    expect(nextBucket("2026-Q4", "quarter", 1)).toBe("2027-Q1");
    expect(nextBucket("2026-12-31", "day", 1)).toBe("2027-01-01");
    expect(nextBucket("2026", "year", 2)).toBe("2028");
    expect(nextBucket("2026-W52", "week", 1)).toBe("2027-W01");
  });
});

describe("runQuery with forecast", () => {
  it("attaches a forecast to line charts over dates only", () => {
    const col = (name: string, type: ColumnInfo["type"]): ColumnInfo => ({ name, type, nullCount: 0, uniqueCount: 0, sample: [] });
    const table = {
      columns: [col("Date", "date"), col("Amount", "number")],
      rows: [["2026-01-03", 10], ["2026-02-03", 20], ["2026-03-03", 30], ["2026-04-03", 40]],
    };
    const line = defaultConfig({ type: "line", measure: { field: "Amount", agg: "sum" }, groupBy: { field: "Date", grain: "month" }, forecast: 2 });
    const r = runQuery(table, [], line);
    expect(r.kind === "series" && r.forecast?.map((p) => p.label)).toEqual(["2026-05", "2026-06"]);
    expect(runQuery(table, [], { ...line, type: "column" })).not.toHaveProperty("forecast");
  });
});
