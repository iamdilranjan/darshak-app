import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { AppId } from "@/lib/connectors/apps/catalog";
import { fetchApp } from "@/lib/connectors/apps/fetch";
import { decryptSecret } from "@/lib/connectors/crypto";
import { fetchSheetSource, fingerprint, runSelect, tableToCsv, type DbConfig } from "@/lib/connectors/fetchers";
import { saveCsvDataset } from "@/lib/connectors/ingest";
import { joinTables, type JoinHow } from "@/lib/datasets/join";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { loadServerTable } from "@/lib/datasets/server-table";
import { toCsv, type DataSource } from "@/lib/connectors/rules";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;

// Every loader is scoped to one workspace: the cron runs with the service key, so a
// report's stored source must never reach another workspace's connections or reports.
export async function loadDb(supabase: Client, id: string, orgId: string): Promise<DbConfig> {
  const { data } = await supabase.from("connections").select("*").eq("id", id).eq("org_id", orgId).maybeSingle();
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
  else if (source.kind === "database") csv = tableToCsv(await runSelect(await loadDb(supabase, source.connectionId, ds.org_id), source.query));
  else if (source.kind === "join") csv = (await joinReports(supabase, source, ds.org_id)).csv;
  else if (source.kind === "app") csv = await appCsv(supabase, source.connectionId, source.resource, ds.org_id);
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
  orgId: string,
): Promise<{ csv: string; matched: number; unmatched: number; truncated: boolean }> {
  const { data } = await supabase
    .from("datasets")
    .select("id, name, file_path, file_name, columns")
    .eq("org_id", orgId)
    .in("id", [spec.leftId, spec.rightId]);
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

// Reads one resource of a saved app connection as CSV (decrypting its keys on the server).
export async function appCsv(supabase: Client, connectionId: string, resource: string, orgId: string): Promise<string> {
  const { data } = await supabase
    .from("app_connections")
    .select("app, config, secret_encrypted")
    .eq("id", connectionId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!data) throw new Error("The app connection was deleted.");
  const secrets = JSON.parse(decryptSecret(data.secret_encrypted)) as Record<string, string>;
  const rows = await fetchApp(data.app as AppId, data.config as Record<string, string>, secrets, resource);
  if (!rows.rows.length) throw new Error("The app returned no data for this choice yet.");
  const csv = toCsv(rows.columns, rows.rows);
  if (csv.length > 25 * 1024 * 1024) throw new Error("That's more than 25 MB of data.");
  return csv;
}
