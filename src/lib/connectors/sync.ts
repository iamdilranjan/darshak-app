import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { decryptSecret } from "@/lib/connectors/crypto";
import { fetchSheetSource, fingerprint, runSelect, tableToCsv, type DbConfig } from "@/lib/connectors/fetchers";
import { saveCsvDataset } from "@/lib/connectors/ingest";
import type { DataSource } from "@/lib/connectors/rules";
import type { ColumnInfo } from "@/lib/datasets/parse";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;

export async function loadDb(supabase: Client, id: string): Promise<DbConfig> {
  const { data } = await supabase.from("connections").select("*").eq("id", id).maybeSingle();
  if (!data) throw new Error("Connection not found.");
  return {
    engine: data.engine as DbConfig["engine"],
    host: data.host,
    port: data.port,
    database: data.database,
    username: data.username,
    password: decryptSecret(data.password_encrypted),
    sslMode: data.ssl_mode as DbConfig["sslMode"],
    caCert: data.ca_cert,
  };
}

// Re-reads a connected report's source. Unchanged data only bumps synced_at.
// Used by the "sync" API (as the user, under RLS) and the background cron (service role).
export async function syncDataset(supabase: Client, datasetId: string): Promise<{ changed: boolean }> {
  const { data: ds } = await supabase
    .from("datasets")
    .select("id, org_id, name, file_path, columns, source")
    .eq("id", datasetId)
    .maybeSingle();
  if (!ds) throw new Error("Report not found.");
  const source = ds.source as unknown as DataSource;
  let csv: string;
  if (source.kind === "gsheet") csv = (await fetchSheetSource(source.url, source.tabs)).csv;
  else if (source.kind === "database") csv = tableToCsv(await runSelect(await loadDb(supabase, source.connectionId), source.query));
  else throw new Error("This report was uploaded from a file, so there's nothing to sync.");

  const hash = fingerprint(csv);
  await saveCsvDataset(supabase, {
    orgId: ds.org_id,
    name: ds.name,
    csv,
    source: { ...source, hash },
    existing: { id: ds.id, filePath: ds.file_path, columns: ds.columns as unknown as ColumnInfo[], hash: source.hash },
  });
  return { changed: hash !== source.hash };
}
