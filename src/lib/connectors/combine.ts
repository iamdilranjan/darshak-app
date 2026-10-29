// Combining several sheet tabs into one table: columns must match (any order,
// any letter case); a "Sheet tab" column records where each row came from.

import { parseFile } from "@/lib/datasets/parse";
import { toCsv } from "@/lib/connectors/rules";
import { checkColumns, mergeRows } from "@/lib/reports/merge";

export const TAB_COLUMN = "Sheet tab";

export async function combineTabs(tabs: { name: string; csv: string }[]): Promise<string> {
  if (tabs.length === 1) return tabs[0].csv;
  const parsed = await Promise.all(tabs.map((t) => parseFile(new File([t.csv], `${t.name}.csv`))));
  const columns = parsed[0].columns.map((c) => c.name);

  let rows = parsed[0].rows.map((r) => [...r, tabs[0].name]);
  for (let i = 1; i < parsed.length; i++) {
    const check = checkColumns(columns, parsed[i].columns.map((c) => c.name));
    if (!check.ok) {
      const diff = [...check.missing.map((c) => `missing "${c}"`), ...check.extra.map((c) => `extra "${c}"`)].slice(0, 4).join(", ");
      throw new Error(`Tab "${tabs[i].name}" has different columns from "${tabs[0].name}" (${diff}). Import them as separate reports instead.`);
    }
    rows = [...rows, ...mergeRows([], parsed[i].rows, check.order).map((r) => [...r, tabs[i].name])];
  }
  return toCsv([...columns, TAB_COLUMN], rows);
}
