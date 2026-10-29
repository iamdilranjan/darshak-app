// Hints for the Data check step: text columns whose values mostly look like
// numbers or dates were probably detected wrong (e.g. a few "N/A" cells).

import { toDate, toNumber } from "@/lib/datasets/analyze";
import type { Cell, ColumnInfo, ColumnType } from "@/lib/datasets/parse";

export type TypeHint = { suggested: ColumnType; reason: string };

// minShare: how much of a text column must look like numbers/dates to suggest a change.
export function suggestTypes(columns: ColumnInfo[], rows: Cell[][], minShare = 0.6): Record<string, TypeHint> {
  const sample = rows.slice(0, 2000);
  const hints: Record<string, TypeHint> = {};
  columns.forEach((col, i) => {
    if (col.type !== "text") return;
    const values = sample.map((r) => r[i]).filter((v): v is Exclude<Cell, null> => v !== null);
    if (values.length < 5) return;
    const share = (test: (v: Exclude<Cell, null>) => boolean) => values.filter(test).length / values.length;

    const numeric = share((v) => toNumber(v) !== null);
    if (numeric >= minShare) {
      hints[col.name] = { suggested: "number", reason: `${Math.round(numeric * 100)}% of values are numbers` };
      return;
    }
    const dates = share((v) => toDate(v) !== null);
    if (dates >= minShare) hints[col.name] = { suggested: "date", reason: `${Math.round(dates * 100)}% of values are dates` };
  });
  return hints;
}

export const TYPE_LABELS: Record<ColumnType, string> = {
  text: "Text",
  number: "Number",
  integer: "Whole number",
  date: "Date",
  boolean: "Yes / No",
};
