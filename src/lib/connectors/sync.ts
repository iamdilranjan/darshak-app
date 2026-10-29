import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { decryptSecret } from "@/lib/connectors/crypto";
import { fetchSheetSource, fingerprint, runSelect, tableToCsv, type DbConfig } from "@/lib/connectors/fetchers";
import { saveCsvDataset } from "@/lib/connectors/ingest";
import { joinTables, type JoinHow } from "@/lib/datasets/join";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { loadServerTable } from "@/lib/datasets/server-table";
import { toCsv, type DataSource } from "@/lib/connectors/rules";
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
  else if (source.kind === "join") csv = (await joinReports(supabase, source)).csv;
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

// Loads two reports' data (through the caller's client, so RLS applies) and joins them.
export async function joinReports(
  supabase: Client,
  spec: { leftId: string; rightId: string; leftKey: string; rightKey: string; how: JoinHow },
): Promise<{ csv: string; matched: number; unmatched: number; truncated: boolean }> {
  const { data } = await supabase.from("datasets").select("id, name, file_path, file_name, columns").in("id", [spec.leftId, spec.rightId]);
  const left = data?.find((d) => d.id === spec.leftId);
  const right = data?.find((d) => d.id === spec.rightId);
  if (!left || !right) throw new Error("One of the joined reports was deleted.");
  const load = (d: NonNullable<typeof left>) =>
    loadServerTable(supabase, { filePath: d.file_path, fileName: d.file_name, columns: d.columns as unknown as ColumnInfo[] });
  const [lt, rt] = await Promise.all([load(left), load(right)]);
  const joined = joinTables(lt, rt, { leftKey: spec.leftKey, rightKey: spec.rightKey, how: spec.how, rightName: right.name });
  const csv = toCsv(joined.columns, joined.rows);
  if (csv.length > 25 * 1024 * 1024) throw new Error("The joined data is over 25 MB. Join smaller reports or use an inner join.");
  return { csv, matched: joined.matched, unmatched: joined.unmatched, truncated: joined.truncated };
}
