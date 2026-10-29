import { describe, expect, it } from "vitest";

import type { ColumnInfo } from "@/lib/datasets/parse";
import { driverSteps, findDrivers } from "@/lib/query/drivers";
import type { Table } from "@/lib/query/engine";

const col = (name: string, type: ColumnInfo["type"], uniqueCount = 0): ColumnInfo => ({ name, type, nullCount: 0, uniqueCount, sample: [] });

const table: Table = {
  columns: [col("Date", "date"), col("Region", "text", 3), col("Product", "text", 2), col("Order ID", "text", 8), col("Revenue", "number")],
  rows: [
    ["2026-02-03", "North", "Shoes", "1", 100],
    ["2026-02-09", "South", "Bags", "2", 300],
    ["2026-02-15", "West", "Shoes", "3", 200],
    ["2026-03-02", "North", "Shoes", "4", 120],
    ["2026-03-05", "South", "Bags", "5", 100],
    ["2026-03-20", "West", "Shoes", "6", 230],
    ["2026-03-21", "West", "Bags", "7", 20],
  ],
};

describe("findDrivers", () => {
  const report = findDrivers(table, [], { measure: { field: "Revenue", agg: "sum" }, dateField: "Date" });

  it("compares the latest month with the one before", () => {
    expect([report.previous.period, report.current.period]).toEqual(["2026-02", "2026-03"]);
    expect([report.previous.value, report.current.value, report.change]).toEqual([600, 470, -130]);
  });

  it("ranks the groups that moved the total most, skipping ID columns", () => {
    expect(report.dims.map((d) => d.field)).not.toContain("Order ID");
    const region = report.dims.find((d) => d.field === "Region")!;
    expect(region.items[0]).toMatchObject({ label: "South", delta: -200 });
    expect(region.items[0].share).toBeCloseTo(200 / 130);
  });

  it("builds a waterfall from last month to this month", () => {
    const region = report.dims.find((d) => d.field === "Region")!;
    const steps = driverSteps(report, region);
    expect(steps[0]).toEqual({ label: "Feb 2026", value: 600 });
    expect(steps.reduce((s, p) => s + p.value, 0)).toBe(470);
  });
});
