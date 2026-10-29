import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { DataSource } from "@/lib/connectors/rules";
import { analyzeDataset } from "@/lib/datasets/analyze";
import { applyColumnTypes, parseFile, type ColumnInfo } from "@/lib/datasets/parse";
import type { Database, Json } from "@/lib/supabase/database.types";

// Turns CSV text from a connector into a dataset: parse, analyze, store the file,
// then create the dataset row (new) or replace its data (sync). Runs with the
// user's RLS-scoped client, so storage and row access are checked as usual.
export async function saveCsvDataset(
  supabase: SupabaseClient<Database>,
  {
    orgId,
    name,
    csv,
    source,
    existing,
  }: {
    orgId: string;
    name: string;
    csv: string;
    source: DataSource;
    existing?: { id: string; filePath: string; columns: Pick<ColumnInfo, "name" | "type">[] };
  },
): Promise<string> {
  const file = new File([csv], `${name.replace(/[^\w.-]+/g, "_") || "data"}.csv`, { type: "text/csv" });
  // A sync keeps the column types the user confirmed earlier.
  const parsed = applyColumnTypes(await parseFile(file), existing?.columns);
  const analysis = analyzeDataset(parsed);

  const id = existing?.id ?? crypto.randomUUID();
  const path = `${orgId}/${id}/${existing ? `sync-${Date.now()}` : "data"}.csv`;
  const { error: uploadError } = await supabase.storage.from("datasets").upload(path, file, { contentType: "text/csv" });
  if (uploadError) throw new Error(uploadError.message);

  const now = new Date().toISOString();
  const fields = {
    file_path: path,
    file_name: file.name,
    file_type: "csv",
    file_size: file.size,
    row_count: parsed.rowCount,
    column_count: parsed.columns.length,
    columns: parsed.columns as unknown as NonNullable<Json>,
    preview: parsed.preview as unknown as NonNullable<Json>,
    analysis: analysis as unknown as NonNullable<Json>,
    analyzed_at: now,
    source: source as unknown as NonNullable<Json>,
    synced_at: now,
  };

  const { error } = existing
    ? await supabase.from("datasets").update(fields).eq("id", id)
    : await supabase.from("datasets").insert({ id, org_id: orgId, name, ...fields });
  if (error) {
    await supabase.storage.from("datasets").remove([path]);
    throw new Error(error.message);
  }
  if (existing) await supabase.storage.from("datasets").remove([existing.filePath]);
  return id;
}
