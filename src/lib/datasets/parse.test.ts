import { describe, expect, it } from "vitest";

import { suggestTypes } from "./data-check";
import { applyColumnTypes, fileTypeOf, parseFile, plainNumber } from "./parse";

const file = (name: string, content: string) => new File([content], name);

describe("parseFile", () => {
  it("parses CSV and detects column types", async () => {
    const csv = [
      "Order ID,Date,Region,Revenue,Paid",
      "1,2026-01-05,West,\"1,250.50\",yes",
      "2,2026-01-06,South,980,no",
      "3,2026-01-07,,1200,yes",
    ].join("\n");

    const result = await parseFile(file("sales.csv", csv));

    expect(result.rowCount).toBe(3);
    expect(result.columns.map((c) => [c.name, c.type])).toEqual([
      ["Order ID", "integer"],
      ["Date", "date"],
      ["Region", "text"],
      ["Revenue", "number"],
      ["Paid", "boolean"],
    ]);
    expect(result.columns[2]).toMatchObject({ nullCount: 1, uniqueCount: 2 });
    expect(result.preview[0]).toEqual(["1", "2026-01-05", "West", "1,250.50", "yes"]);
  });

  it("names blank and duplicate headers", async () => {
    const result = await parseFile(file("x.csv", "a,,a\n1,2,3"));
    expect(result.columns.map((c) => c.name)).toEqual(["a", "column_2", "a_2"]);
  });

  it("parses a JSON array of objects, merging keys", async () => {
    const json = JSON.stringify([{ name: "A", sales: 10 }, { name: "B", region: "West" }]);
    const result = await parseFile(file("data.json", json));

    expect(result.columns.map((c) => c.name)).toEqual(["name", "sales", "region"]);
    expect(result.preview).toEqual([
      ["A", 10, null],
      ["B", null, "West"],
    ]);
  });

  it("unwraps { data: [...] } JSON", async () => {
    const result = await parseFile(file("d.json", JSON.stringify({ data: [{ x: 1 }] })));
    expect(result.rowCount).toBe(1);
  });

  it("rejects bad input", async () => {
    await expect(parseFile(file("x.txt", "a"))).rejects.toThrow("Unsupported");
    await expect(parseFile(file("x.json", "{oops"))).rejects.toThrow("valid JSON");
    await expect(parseFile(file("x.json", "[1,2]"))).rejects.toThrow("array of objects");
    await expect(parseFile(file("x.csv", "a,b"))).rejects.toThrow("no data rows");
  });
});

describe("fileTypeOf", () => {
  it("reads the extension case-insensitively", () => {
    expect(fileTypeOf("Report.XLSX")).toBe("xlsx");
    expect(fileTypeOf("notes.txt")).toBeNull();
  });
});

describe("number formats", () => {
  it("reads rupee, dollar, Indian and Western grouping, and accounting negatives", async () => {
    const csv = ["Revenue,Cost,Note", '"₹1,23,000.00","$1,234",x', '"Rs. 500",(250),y', '"₹12,34,567","1,000,000",z'].join("\n");
    const result = await parseFile(file("m.csv", csv));
    expect(result.columns.map((c) => c.type)).toEqual(["number", "integer", "text"]);
    expect(plainNumber("₹1,23,000.00")).toBe("123000.00");
    expect(plainNumber("(250)")).toBe("-250");
    expect(plainNumber("-₹25,000.00")).toBe("-25000.00");
    expect(plainNumber("12,3,4")).toBeNull();
    expect(plainNumber("abc")).toBeNull();
  });
});

describe("header detection", () => {
  it("skips a title row and blank rows above the real header", async () => {
    const csv = ["Monthly Sales Report,,", ",,", "Region,Month,Revenue", "West,Jan,100", "South,Jan,200"].join("\n");
    const result = await parseFile(file("t.csv", csv));
    expect(result.columns.map((c) => c.name)).toEqual(["Region", "Month", "Revenue"]);
    expect(result.rowCount).toBe(2);
  });

  it("keeps a normal first-row header", async () => {
    const result = await parseFile(file("t.csv", "a,b\n1,2"));
    expect(result.columns.map((c) => c.name)).toEqual(["a", "b"]);
  });
});

describe("applyColumnTypes", () => {
  it("re-applies saved types by column name", async () => {
    const parsed = await parseFile(file("x.csv", "Code,Amount\n001,5\n002,N/A"));
    const fixed = applyColumnTypes(parsed, [{ name: "Amount", type: "number" }]);
    expect(fixed.columns.map((c) => c.type)).toEqual([parsed.columns[0].type, "number"]);
  });
});

describe("suggestTypes", () => {
  it("flags text columns that are mostly numbers or dates", async () => {
    const lines = ["Amount,When,City"];
    for (let i = 0; i < 9; i++) lines.push(`${i * 10},2026-01-0${i + 1},Pune`);
    lines.push("N/A,unknown,Delhi");
    const parsed = await parseFile(file("x.csv", lines.join("\n")));
    // 10% junk keeps them as text, but the hints catch it.
    expect(parsed.columns.map((c) => c.type)).toEqual(["text", "text", "text"]);
    expect(suggestTypes(parsed.columns, parsed.rows)).toEqual({
      Amount: { suggested: "number", reason: "90% of values are numbers" },
      When: { suggested: "date", reason: "90% of values are dates" },
    });
  });
});
