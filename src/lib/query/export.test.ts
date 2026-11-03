import { describe, expect, it } from "vitest";

import { sheetToCsv } from "./export";

describe("sheetToCsv", () => {
  it("stops text from running as a spreadsheet formula", () => {
    const csv = sheetToCsv({ headers: ["Name", "Value"], rows: [["=HYPERLINK(\"http://x\")", -5], ["@SUM(A1)", 3], ["+1", 0]] });
    expect(csv.split("\r\n")).toEqual(["Name,Value", "\"'=HYPERLINK(\"\"http://x\"\")\",-5", "'@SUM(A1),3", "'+1,0"]);
  });

  it("leaves numbers and ordinary text alone", () => {
    expect(sheetToCsv({ headers: ["A"], rows: [["Delhi"], [-12.5]] })).toBe("A\r\nDelhi\r\n-12.5");
  });
});
