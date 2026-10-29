import { describe, expect, it } from "vitest";

import { combineTabs } from "@/lib/connectors/combine";
import { parseFile } from "@/lib/datasets/parse";

describe("combineTabs", () => {
  it("stacks tabs with matching columns and adds the tab name", async () => {
    const csv = await combineTabs([
      { name: "Jan", csv: "Region,Revenue\nWest,10" },
      { name: "Feb", csv: "Monthly report,\n,\nrevenue,REGION\n20,South" },
    ]);
    const parsed = await parseFile(new File([csv], "x.csv"));
    expect(parsed.columns.map((c) => c.name)).toEqual(["Region", "Revenue", "Sheet tab"]);
    expect(parsed.preview).toEqual([
      ["West", "10", "Jan"],
      ["South", "20", "Feb"],
    ]);
  });

  it("explains which tab doesn't match", async () => {
    await expect(
      combineTabs([
        { name: "Requests", csv: "Client,Revenue\nA,1" },
        { name: "Logs", csv: "Time,Event\n1,x" },
      ]),
    ).rejects.toThrow(/Tab "Logs" has different columns/);
  });

  it("passes a single tab through untouched", async () => {
    expect(await combineTabs([{ name: "Only", csv: "a,b\n1,2" }])).toBe("a,b\n1,2");
  });
});
