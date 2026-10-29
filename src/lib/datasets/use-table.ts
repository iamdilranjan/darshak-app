"use client";

import { useEffect, useState } from "react";

import { applyColumnTypes, parseFile, type ColumnInfo } from "@/lib/datasets/parse";
import type { Table } from "@/lib/query/engine";
import { createClient } from "@/lib/supabase/client";

export type DatasetRef = {
  id: string;
  name: string;
  filePath: string;
  fileName: string;
  // Saved column types (from Data check) win over re-detected ones.
  columns?: Pick<ColumnInfo, "name" | "type">[];
};

// One download + parse per dataset version (its file path) per page session,
// shared by every widget using it. A sync writes a new file, so it gets a new key.
const cache = new Map<string, Promise<Table>>();
const keyOf = (ref: Pick<DatasetRef, "id" | "filePath">) => `${ref.id}:${ref.filePath}`;

export function loadTable(ref: DatasetRef): Promise<Table> {
  const key = keyOf(ref);
  let pending = cache.get(key);
  if (!pending) {
    pending = (async () => {
      const { data, error } = await createClient().storage.from("datasets").download(ref.filePath);
      if (error || !data) throw new Error(error?.message ?? "Couldn't download the dataset.");
      const parsed = applyColumnTypes(await parseFile(new File([data], ref.fileName)), ref.columns);
      return { columns: parsed.columns, rows: parsed.rows };
    })();
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}

// Seed the cache with a table we already parsed (e.g. right after upload).
export function primeTable(ref: Pick<DatasetRef, "id" | "filePath">, table: Table) {
  cache.set(keyOf(ref), Promise.resolve(table));
}

type State = { status: "idle" | "loading" } | { status: "ready"; table: Table } | { status: "error"; message: string };

export function useTable(ref: DatasetRef | null) {
  const [state, setState] = useState<State & { id?: string }>({ status: "idle" });

  useEffect(() => {
    if (!ref) return;
    let cancelled = false;
    loadTable(ref).then(
      (table) => !cancelled && setState({ status: "ready", table, id: keyOf(ref) }),
      (e: unknown) =>
        !cancelled && setState({ status: "error", message: e instanceof Error ? e.message : "Failed to load.", id: keyOf(ref) }),
    );
    return () => {
      cancelled = true;
    };
  }, [ref]);

  // A stale result for a different dataset counts as loading.
  if (!ref) return { status: "idle" } as const;
  if (state.id !== keyOf(ref)) return { status: "loading" } as const;
  return state;
}
