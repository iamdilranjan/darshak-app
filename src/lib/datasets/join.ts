import type { Cell } from "@/lib/datasets/parse";
import type { Table } from "@/lib/query/engine";

export type JoinHow = "left" | "inner";
export type JoinSpec = { leftKey: string; rightKey: string; how: JoinHow; rightName: string };
export type JoinResult = { columns: string[]; rows: Cell[][]; matched: number; unmatched: number; truncated: boolean };

const MAX_ROWS = 200_000;

// "P-001", " p-001 ", 1 and "1.0" should all find each other.
export function joinKey(v: Cell): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s) return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) && /^-?[\d,]*\.?\d+$/.test(s) ? String(n) : s.toLowerCase();
}

// Joins two tables on one key column each, like a spreadsheet VLOOKUP that keeps
// every match. "left" keeps every row of the first table; "inner" only matching rows.
export function joinTables(left: Table, right: Table, spec: JoinSpec): JoinResult {
  const li = left.columns.findIndex((c) => c.name === spec.leftKey);
  const ri = right.columns.findIndex((c) => c.name === spec.rightKey);
  if (li < 0) throw new Error(`Column "${spec.leftKey}" isn't in the first report.`);
  if (ri < 0) throw new Error(`Column "${spec.rightKey}" isn't in the second report.`);

  const lookup = new Map<string, Cell[][]>();
  for (const row of right.rows) {
    const k = joinKey(row[ri] ?? null);
    if (k === null) continue;
    const list = lookup.get(k);
    if (list) list.push(row);
    else lookup.set(k, [row]);
  }

  // Right-hand columns, minus its key; clashing names get the report's name in front.
  const leftNames = new Set(left.columns.map((c) => c.name));
  const keep = right.columns.map((c, i) => ({ c, i })).filter(({ i }) => i !== ri);
  const columns = [
    ...left.columns.map((c) => c.name),
    ...keep.map(({ c }) => (leftNames.has(c.name) ? `${spec.rightName} · ${c.name}` : c.name)),
  ];

  const rows: Cell[][] = [];
  let matched = 0;
  let unmatched = 0;
  let truncated = false;
  for (const row of left.rows) {
    const k = joinKey(row[li] ?? null);
    const hits = k === null ? undefined : lookup.get(k);
    if (hits) {
      matched++;
      for (const hit of hits) rows.push([...row, ...keep.map(({ i }) => hit[i] ?? null)]);
    } else {
      unmatched++;
      if (spec.how === "left") rows.push([...row, ...keep.map(() => null)]);
    }
    if (rows.length > MAX_ROWS) {
      rows.length = MAX_ROWS;
      truncated = true;
      break;
    }
  }
  return { columns, rows, matched, unmatched, truncated };
}

// The best guess at matching key columns: same name first, then names that look like IDs.
export function suggestKeys(left: string[], right: string[]): { leftKey: string; rightKey: string } | null {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const l of left) {
    const r = right.find((x) => norm(x) === norm(l));
    if (r && /id|code|sku|no|number|key|name/i.test(l)) return { leftKey: l, rightKey: r };
  }
  for (const l of left) {
    const r = right.find((x) => norm(x) === norm(l));
    if (r) return { leftKey: l, rightKey: r };
  }
  return null;
}
