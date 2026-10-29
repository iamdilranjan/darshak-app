import { decryptSecret, encryptSecret } from "@/lib/connectors/crypto";
import { fetchSheetCsv, runSelect, tableToCsv, type DbConfig } from "@/lib/connectors/fetchers";
import { saveCsvDataset } from "@/lib/connectors/ingest";
import type { DataSource } from "@/lib/connectors/rules";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

type Body =
  | { action: "test"; connection: DbInput }
  | { action: "save-connection"; orgId: string; name: string; connection: DbInput }
  | { action: "preview"; connectionId: string; query: string }
  | { action: "import-sheet"; orgId: string; url: string; name?: string }
  | { action: "import-db"; orgId: string; connectionId: string; query: string; name?: string }
  | { action: "sync"; datasetId: string };

type DbInput = {
  engine: string;
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  sslMode: string;
  caCert?: string;
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body?.action) return Response.json({ error: "Bad request." }, { status: 400 });

  try {
    switch (body.action) {
      case "test": {
        await runSelect(cleanDb(body.connection), "select 1 as ok", 1);
        return Response.json({ ok: true });
      }

      case "save-connection": {
        const db = cleanDb(body.connection);
        await runSelect(db, "select 1 as ok", 1);
        const { data, error } = await supabase
          .from("connections")
          .insert({
            org_id: body.orgId,
            name: (body.name || `${db.database} on ${db.host}`).slice(0, 80),
            engine: db.engine,
            host: db.host,
            port: db.port,
            database: db.database,
            username: db.username,
            password_encrypted: encryptSecret(db.password),
            ssl_mode: db.sslMode,
            ca_cert: db.caCert || null,
          })
          .select("id, name, engine, host, database")
          .single();
        if (error || !data) throw new Error(error?.message ?? "Couldn't save the connection.");
        return Response.json({ connection: data });
      }

      case "preview": {
        const data = await runSelect(await loadDb(supabase, body.connectionId), body.query, 20);
        return Response.json({ columns: data.columns, rows: data.rows.map((r) => r.map(display)) });
      }

      case "import-sheet": {
        const csv = await fetchSheetCsv(body.url);
        const id = await saveCsvDataset(supabase, {
          orgId: body.orgId,
          name: (body.name?.trim() || "Google Sheet").slice(0, 200),
          csv,
          source: { kind: "gsheet", url: body.url.trim() },
        });
        return Response.json({ datasetId: id });
      }

      case "import-db": {
        const data = await runSelect(await loadDb(supabase, body.connectionId), body.query);
        const id = await saveCsvDataset(supabase, {
          orgId: body.orgId,
          name: (body.name?.trim() || "Database query").slice(0, 200),
          csv: tableToCsv(data),
          source: { kind: "database", connectionId: body.connectionId, query: body.query },
        });
        return Response.json({ datasetId: id, truncated: data.truncated });
      }

      case "sync": {
        const { data: ds } = await supabase
          .from("datasets")
          .select("id, org_id, name, file_path, columns, source")
          .eq("id", body.datasetId)
          .maybeSingle();
        if (!ds) return Response.json({ error: "Report not found." }, { status: 404 });
        const source = ds.source as unknown as DataSource;
        let csv: string;
        if (source.kind === "gsheet") csv = await fetchSheetCsv(source.url);
        else if (source.kind === "database") csv = tableToCsv(await runSelect(await loadDb(supabase, source.connectionId), source.query));
        else return Response.json({ error: "This report was uploaded from a file, so there's nothing to sync." }, { status: 400 });

        await saveCsvDataset(supabase, {
          orgId: ds.org_id,
          name: ds.name,
          csv,
          source,
          existing: { id: ds.id, filePath: ds.file_path, columns: ds.columns as unknown as ColumnInfo[] },
        });
        return Response.json({ ok: true });
      }
    }
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Something went wrong." }, { status: 400 });
  }
  return Response.json({ error: "Unknown action." }, { status: 400 });
}

function cleanDb(input: DbInput): DbConfig {
  const engine = input?.engine === "mysql" ? "mysql" : input?.engine === "postgres" ? "postgres" : null;
  if (!engine) throw new Error("Choose PostgreSQL or MySQL.");
  const host = String(input.host ?? "").trim();
  const port = Number(input.port);
  if (!/^[a-zA-Z0-9.-]{1,255}$/.test(host)) throw new Error("Enter a valid host name.");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Enter a valid port.");
  for (const [label, v] of [["Database", input.database], ["Username", input.username]] as const) {
    if (!String(v ?? "").trim()) throw new Error(`${label} is required.`);
  }
  return {
    engine,
    host,
    port,
    database: String(input.database).trim(),
    username: String(input.username).trim(),
    password: String(input.password ?? ""),
    sslMode: input.sslMode === "require" || input.sslMode === "disable" ? input.sslMode : "verify",
    caCert: cleanCa(input.caCert),
  };
}

// RLS returns the connection only to members of its workspace.
async function loadDb(supabase: Awaited<ReturnType<typeof createClient>>, id: string): Promise<DbConfig> {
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

function cleanCa(pem: unknown) {
  const text = typeof pem === "string" ? pem.trim() : "";
  if (!text) return null;
  if (!/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(text) || text.length > 20_000) {
    throw new Error("The CA certificate should be PEM text starting with -----BEGIN CERTIFICATE-----.");
  }
  return text;
}

function display(v: unknown) {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  return typeof v === "object" ? JSON.stringify(v) : (v as string | number | boolean);
}
