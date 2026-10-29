import { describe, expect, it } from "vitest";

import { joinKey, joinTables, suggestKeys } from "@/lib/datasets/join";
import type { ColumnInfo } from "@/lib/datasets/parse";
import type { Table } from "@/lib/query/engine";

const col = (name: string, type: ColumnInfo["type"] = "text"): ColumnInfo => ({ name, type, nullCount: 0, uniqueCount: 0, sample: [] });

const sales: Table = {
  columns: [col("Order"), col("Product ID"), col("Revenue", "number")],
  rows: [
    ["O1", "P-1", 100],
    ["O2", " p-2 ", 200],
    ["O3", "P-9", 50],
    ["O4", null, 10],
  ],
};
const products: Table = {
  columns: [col("product_id"), col("Category"), col("Revenue", "number")],
  rows: [
    ["P-1", "Shoes", 1],
    ["P-2", "Bags", 2],
  ],
};

describe("joinTables", () => {
  it("keeps every left row and adds matching columns (left join)", () => {
    const j = joinTables(sales, products, { leftKey: "Product ID", rightKey: "product_id", how: "left", rightName: "Products" });
    expect(j.columns).toEqual(["Order", "Product ID", "Revenue", "Category", "Products · Revenue"]);
    expect(j.rows.map((r) => r[3])).toEqual(["Shoes", "Bags", null, null]);
    expect([j.matched, j.unmatched]).toEqual([2, 2]);
  });

  it("drops unmatched rows for an inner join", () => {
    const j = joinTables(sales, products, { leftKey: "Product ID", rightKey: "product_id", how: "inner", rightName: "Products" });
    expect(j.rows.map((r) => r[0])).toEqual(["O1", "O2"]);
  });

  it("matches numbers written differently", () => {
    expect(joinKey("1,000")).toBe(joinKey(1000));
    expect(joinKey("7.0")).toBe(joinKey(7));
    expect(joinKey("  ")).toBeNull();
  });

  it("suggests ID-like columns with the same name", () => {
    expect(suggestKeys(["Order", "Product ID"], ["product_id", "Category"])).toEqual({ leftKey: "Product ID", rightKey: "product_id" });
  });
});
