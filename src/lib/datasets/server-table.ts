import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { parseFile } from "@/lib/datasets/parse";
import type { Table } from "@/lib/query/engine";
import type { Database } from "@/lib/supabase/database.types";

// Small in-memory cache so consecutive chat messages don't re-download the file.
// Keyed by storage path (unique per upload). Callers must load the dataset row
// through the user's RLS-scoped client first — that is the access check.
const MAX_ENTRIES = 4;
const cache = new Map<string, Table>();

export async function loadServerTable(
  supabase: SupabaseClient<Database>,
  dataset: { filePath: string; fileName: string },
): Promise<Table> {
  const hit = cache.get(dataset.filePath);
  if (hit) return hit;

  const { data, error } = await supabase.storage.from("datasets").download(dataset.filePath);
  if (error || !data) throw new Error("Couldn't read this dataset's file.");

  const parsed = await parseFile(new File([data], dataset.fileName));
  const table = { columns: parsed.columns, rows: parsed.rows };
  cache.set(dataset.filePath, table);
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  return table;
}
