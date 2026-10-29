import { describe, expect, it } from "vitest";

import { analyzeDataset } from "@/lib/datasets/analyze";
import { parseFile } from "@/lib/datasets/parse";
import { defaultConfig } from "@/lib/query/engine";
import { buildSnapshot } from "@/lib/reports/share";

describe("buildSnapshot", () => {
  it("stores computed results in layout order with report filters, and no raw rows", async () => {
    const parsed = await parseFile(new File(["Region,Revenue\nWest,10\nSouth,20\nWest,5"], "d.csv"));
    const table = { columns: parsed.columns, rows: parsed.rows };
    const kpi = defaultConfig({ type: "kpi", title: "Total", measure: { field: "Revenue", agg: "sum" } });
    const bar = defaultConfig({ type: "bar", title: "By region", measure: { field: "Revenue", agg: "sum" }, groupBy: { field: "Region" } });

    const snap = buildSnapshot({
      name: "Sales",
      table,
      metrics: [],
      analysis: analyzeDataset(parsed),
      widgets: [
        { id: "b", datasetId: "d", config: bar },
        { id: "k", datasetId: "d", config: kpi },
      ],
      layout: [
        { i: "b", x: 0, y: 3, w: 12, h: 7 },
        { i: "k", x: 0, y: 0, w: 3, h: 3 },
      ],
      filters: [{ field: "Region", op: "eq", value: "West" }],
      filterText: "Filters: Region = West",
    });

    expect(snap.widgets.map((w) => w.config.title)).toEqual(["Total", "By region"]);
    expect(snap.widgets[0].result).toMatchObject({ kind: "single", value: 15 });
    expect(snap.widgets[1].result).toMatchObject({ kind: "series", points: [{ label: "West", value: 15 }] });
    // The saved config is the widget's own, not polluted with the report filter.
    expect(snap.widgets[0].config.filters).toEqual([]);
    // Whole-file insights would leak other regions, so filtered shares drop them.
    expect(snap.summary).toBeNull();
    expect(snap.rowCount).toBe(2);
    expect(JSON.stringify(snap)).not.toContain("South");
  });
});
