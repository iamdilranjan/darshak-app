import { describe, expect, it } from "vitest";

import { fileTypeOf, parseFile } from "./parse";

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
