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

// One download + parse per dataset per page session, shared by every widget using it.
const cache = new Map<string, Promise<Table>>();

export function loadTable(ref: DatasetRef): Promise<Table> {
  let pending = cache.get(ref.id);
  if (!pending) {
    pending = (async () => {
      const { data, error } = await createClient().storage.from("datasets").download(ref.filePath);
      if (error || !data) throw new Error(error?.message ?? "Couldn't download the dataset.");
      const parsed = applyColumnTypes(await parseFile(new File([data], ref.fileName)), ref.columns);
      return { columns: parsed.columns, rows: parsed.rows };
    })();
    pending.catch(() => cache.delete(ref.id));
    cache.set(ref.id, pending);
  }
  return pending;
}

// Seed the cache with a table we already parsed (e.g. right after upload).
export function primeTable(id: string, table: Table) {
  cache.set(id, Promise.resolve(table));
}

type State = { status: "idle" | "loading" } | { status: "ready"; table: Table } | { status: "error"; message: string };

export function useTable(ref: DatasetRef | null) {
  const [state, setState] = useState<State & { id?: string }>({ status: "idle" });

  useEffect(() => {
    if (!ref) return;
    let cancelled = false;
    loadTable(ref).then(
      (table) => !cancelled && setState({ status: "ready", table, id: ref.id }),
      (e: unknown) =>
        !cancelled && setState({ status: "error", message: e instanceof Error ? e.message : "Failed to load.", id: ref.id }),
    );
    return () => {
      cancelled = true;
    };
  }, [ref]);

  // A stale result for a different dataset counts as loading.
  if (!ref) return { status: "idle" } as const;
  if (state.id !== ref.id) return { status: "loading" } as const;
  return state;
}
