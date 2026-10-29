// Appending a new file to an existing report: columns must match by name
// (order and letter case don't matter). Rows are re-ordered to the report's columns.

import type { Cell } from "@/lib/datasets/parse";

export type MergeCheck = { ok: true; order: number[] } | { ok: false; missing: string[]; extra: string[] };

export function checkColumns(existing: string[], incoming: string[]): MergeCheck {
  const norm = (s: string) => s.trim().toLowerCase();
  const incomingIndex = new Map(incoming.map((c, i) => [norm(c), i]));
  const missing = existing.filter((c) => !incomingIndex.has(norm(c)));
  const existingSet = new Set(existing.map(norm));
  const extra = incoming.filter((c) => !existingSet.has(norm(c)));
  if (missing.length || extra.length) return { ok: false, missing, extra };
  return { ok: true, order: existing.map((c) => incomingIndex.get(norm(c))!) };
}

export function mergeRows(base: Cell[][], incoming: Cell[][], order: number[]): Cell[][] {
  return [...base, ...incoming.map((row) => order.map((i) => row[i] ?? null))];
}
