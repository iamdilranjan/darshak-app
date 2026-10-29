import { describe, expect, it } from "vitest";

import { checkColumns, mergeRows } from "@/lib/reports/merge";

describe("checkColumns", () => {
  it("matches columns regardless of order and case", () => {
    expect(checkColumns(["Date", "Region", "Revenue"], ["revenue", "DATE", "Region "])).toEqual({ ok: true, order: [1, 2, 0] });
  });

  it("reports missing and extra columns", () => {
    expect(checkColumns(["Date", "Revenue"], ["Date", "Sales", "Notes"])).toEqual({
      ok: false,
      missing: ["Revenue"],
      extra: ["Sales", "Notes"],
    });
  });
});

describe("mergeRows", () => {
  it("appends incoming rows in the report's column order", () => {
    expect(mergeRows([["2026-01-01", 10]], [[20, "2026-02-01"]], [1, 0])).toEqual([
      ["2026-01-01", 10],
      ["2026-02-01", 20],
    ]);
  });
});
