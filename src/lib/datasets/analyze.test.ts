import { describe, expect, it } from "vitest";

import { analyzeDataset, fmtNum, toDate, toNumber, type NumericStats } from "./analyze";
import { parseFile } from "./parse";

async function analyzeCsv(lines: string[]) {
  const parsed = await parseFile(new File([lines.join("\n")], "data.csv"));
  return analyzeDataset(parsed);
}

describe("analyzeDataset", () => {
  it("picks revenue as the measure, skips ID columns and builds charts", async () => {
    const rows = ["Order ID,Date,Region,Unit Price,Units,Revenue"];
    for (let i = 0; i < 40; i++) {
      // Over 62 days apart, so the trend groups by month rather than by day.
      const month = i < 20 ? "01" : "04";
      const region = i % 4 === 0 ? "South" : "West";
      rows.push(`${1000 + i},2026-${month}-${String((i % 20) + 1).padStart(2, "0")},${region},100,${i + 1},${(i + 1) * 100}`);
    }

    const a = await analyzeCsv(rows);

    expect(a.measure).toBe("Revenue");
    expect(a.dateColumn).toBe("Date");
    expect(a.charts.map((c) => c.id)).toEqual(["trend", "by-Region", "distribution"]);

    const trend = a.charts.find((c) => c.id === "trend")!;
    expect(trend.data).toEqual([
      { label: "2026-01", value: 21000 },
      { label: "2026-04", value: 61000 },
    ]);

    const byRegion = a.charts.find((c) => c.id === "by-Region")!;
    expect(byRegion.data[0].label).toBe("West");

    expect(a.insights.find((i) => i.kind === "trend")).toMatchObject({ tone: "positive" });
    expect(a.insights.find((i) => i.kind === "top")?.title).toBe("West leads Region");
    // Units and Revenue rise together perfectly.
    expect(a.insights.find((i) => i.kind === "correlation")?.title).toContain("move together");

    const revenue = a.stats.Revenue as NumericStats;
    expect(revenue).toMatchObject({ kind: "numeric", min: 100, max: 4000, sum: 82000 });
  });

  it("flags outliers and missing values", async () => {
    const rows = ["Name,Amount"];
    for (let i = 0; i < 30; i++) rows.push(`${i % 3 === 0 ? "" : `n${i}`},${i === 29 ? 100000 : 50 + (i % 5)}`);

    const a = await analyzeCsv(rows);

    expect(a.insights.find((i) => i.kind === "outlier")?.title).toBe("1 unusual Amount values");
    expect(a.insights.find((i) => i.kind === "missing")?.detail).toContain("Name");
  });

  it("falls back to counts when there is no numeric measure", async () => {
    const a = await analyzeCsv(["City,Status", "Pune,open", "Pune,closed", "Delhi,open"]);
    expect(a.measure).toBeNull();
    expect(a.charts[0]).toMatchObject({ kind: "bar", valueLabel: "Rows" });
    expect(a.charts[0].data).toEqual([
      { label: "Pune", value: 2 },
      { label: "Delhi", value: 1 },
    ]);
  });
});

describe("helpers", () => {
  it("parses numbers with separators and symbols", () => {
    expect(toNumber("1,250.50")).toBe(1250.5);
    expect(toNumber("₹ 300")).toBe(300);
    expect(toNumber("12%")).toBe(12);
    expect(toNumber("abc")).toBeNull();
  });

  it("parses ISO and day-first dates", () => {
    expect(toDate("2026-03-24")?.toISOString().slice(0, 10)).toBe("2026-03-24");
    expect(toDate("24/03/2026")?.toISOString().slice(0, 10)).toBe("2026-03-24");
    expect(toDate("03/24/2026")?.toISOString().slice(0, 10)).toBe("2026-03-24");
    expect(toDate("31/02/2026")).toBeNull();
  });

  it("formats in Indian units", () => {
    expect(fmtNum(4820000)).toBe("48L");
    expect(fmtNum(250000)).toBe("2.5L");
    expect(fmtNum(32000000)).toBe("3.2Cr");
    expect(fmtNum(1232)).toBe("1,232");
  });
});
