import { describe, expect, it } from "vitest";

import { toWidgetConfig, ToolArgumentError, type FieldInfo } from "@/lib/ai/tools";

const fields: FieldInfo[] = [
  { name: "Order Date", type: "date" },
  { name: "Region", type: "text" },
  { name: "Revenue", type: "number" },
  { name: "Profit", type: "number" },
];

describe("toWidgetConfig", () => {
  it("builds a grouped chart config, matching field names case-insensitively", () => {
    const c = toWidgetConfig(
      {
        visual: "bar",
        title: "Revenue by region",
        measure_field: "revenue",
        aggregation: "sum",
        group_by: "region",
        filters: [{ field: "Region", op: "neq", value: "East" }],
        limit: 5,
        format: "currency",
      },
      fields,
    );
    expect(c).toMatchObject({
      type: "bar",
      measure: { field: "Revenue", agg: "sum" },
      groupBy: { field: "Region" },
      filters: [{ field: "Region", op: "neq", value: "East" }],
      limit: 5,
      format: "currency",
    });
  });

  it("defaults the date grain to month and ignores group_by on KPIs", () => {
    expect(
      toWidgetConfig({ visual: "line", title: "t", measure_field: "Revenue", aggregation: "sum", group_by: "Order Date" }, fields)
        .groupBy,
    ).toEqual({ field: "Order Date", grain: "month" });
    expect(
      toWidgetConfig({ visual: "kpi", title: "t", measure_field: null, aggregation: "count", group_by: "Region" }, fields).groupBy,
    ).toBeNull();
  });

  it("accepts the new chart types, with histograms binning a number column", () => {
    expect(
      toWidgetConfig({ visual: "histogram", title: "t", measure_field: null, aggregation: "count", group_by: "Revenue" }, fields).groupBy,
    ).toEqual({ field: "Revenue", bins: 10 });
    expect(
      toWidgetConfig({ visual: "donut", title: "t", measure_field: "Revenue", aggregation: "sum", group_by: "Region" }, fields).type,
    ).toBe("donut");
  });

  it("builds two-dimension charts and checks their extra fields", () => {
    expect(
      toWidgetConfig(
        { visual: "stacked", title: "t", measure_field: "Revenue", aggregation: "sum", group_by: "Region", split_by: "Order Date" },
        fields,
      ).series,
    ).toEqual({ field: "Order Date", grain: "month" });
    expect(
      toWidgetConfig({ visual: "scatter", title: "t", measure_field: "Revenue", aggregation: "sum", y_field: "Profit" }, fields),
    ).toMatchObject({ groupBy: null, measure: { field: "Revenue" }, y: { field: "Profit" } });
    expect(
      toWidgetConfig(
        { visual: "bubble", title: "t", measure_field: "Revenue", aggregation: "sum", group_by: "Region", y_field: "Profit", y_aggregation: "max" },
        fields,
      ).y,
    ).toEqual({ field: "Profit", agg: "max" });

    const bad = (args: object) => () => toWidgetConfig({ title: "t", aggregation: "sum", ...args }, fields);
    expect(bad({ visual: "stacked", measure_field: "Revenue", group_by: "Region" })).toThrow(/needs split_by/);
    expect(bad({ visual: "heatmap", measure_field: "Revenue", group_by: "Region", split_by: "Region" })).toThrow(/different/);
    expect(bad({ visual: "scatter", measure_field: "Revenue" })).toThrow(/y_field/);
    expect(bad({ visual: "box", measure_field: "Region", aggregation: "count", group_by: "Order Date" })).toThrow(/number column/);
  });

  it("adds forecasts only to line/area charts over a date", () => {
    const base = { title: "t", measure_field: "Revenue", aggregation: "sum", forecast_periods: 3 };
    expect(toWidgetConfig({ ...base, visual: "line", group_by: "Order Date" }, fields).forecast).toBe(3);
    expect(toWidgetConfig({ ...base, visual: "bar", group_by: "Region" }, fields).forecast).toBeUndefined();
    expect(toWidgetConfig({ ...base, visual: "line", group_by: "Order Date", forecast_periods: 99 }, fields).forecast).toBe(12);
  });

  it("clamps limits and falls back to safe defaults", () => {
    const c = toWidgetConfig(
      { visual: "bar", title: "", measure_field: "Profit", aggregation: "avg", group_by: "Region", limit: 999, sort: "weird", format: "x" },
      fields,
    );
    expect(c).toMatchObject({ limit: 50, sort: "value-desc", format: "number", title: "Result" });
  });

  it("explains mistakes so the model can retry", () => {
    const bad = (args: object) => () => toWidgetConfig(args, fields);
    expect(bad({ visual: "pie", aggregation: "sum" })).toThrow(ToolArgumentError);
    expect(bad({ visual: "kpi", measure_field: "Sales", aggregation: "sum" })).toThrow(/Unknown measure_field "Sales". Use one of/);
    expect(bad({ visual: "kpi", measure_field: "Region", aggregation: "sum" })).toThrow(/not numeric/);
    expect(bad({ visual: "bar", measure_field: "Revenue", aggregation: "sum" })).toThrow(/needs group_by/);
    expect(bad({ visual: "bar", measure_field: "Revenue", aggregation: "sum", group_by: "Profit" })).toThrow(/numeric/);
    expect(bad({ visual: "histogram", measure_field: null, aggregation: "count", group_by: "Region" })).toThrow(/number column/);
    expect(bad({ visual: "kpi", measure_field: null, aggregation: "sum" })).toThrow(/use aggregation 'count'/);
  });
});
