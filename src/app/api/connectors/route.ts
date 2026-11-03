import { encryptSecret } from "@/lib/connectors/crypto";
import { fetchSheetSource, fingerprint, listSheetTabs, runSelect, tableToCsv, type DbConfig } from "@/lib/connectors/fetchers";
import { saveCsvDataset } from "@/lib/connectors/ingest";
import { appInfo, type AppId } from "@/lib/connectors/apps/catalog";
import { fetchApp } from "@/lib/connectors/apps/fetch";
import { appCsv, joinReports, loadDb, syncDataset } from "@/lib/connectors/sync";
import type { SheetTab } from "@/lib/connectors/rules";
import { RATE_LIMITED, withinLimit, type Bucket } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

type Body =
  | { action: "test"; connection: DbInput }
  | { action: "save-connection"; orgId: string; name: string; connection: DbInput }
  | { action: "preview"; connectionId: string; query: string }
  | { action: "sheet-tabs"; url: string }
  | { action: "import-sheet"; orgId: string; url: string; tabs: SheetTab[]; combine: boolean; name?: string }
  | { action: "import-db"; orgId: string; connectionId: string; query: string; name?: string }
  | { action: "sync"; datasetId: string }
  | { action: "join"; orgId: string; leftId: string; rightId: string; leftKey: string; rightKey: string; how: "left" | "inner"; name?: string }
  | { action: "app-test"; app: string; config: Record<string, string>; secrets: Record<string, string> }
  | { action: "app-save"; orgId: string; app: string; name: string; config: Record<string, string>; secrets: Record<string, string> }
  | { action: "app-import"; orgId: string; connectionId: string; resource: string; name?: string };

// The workspace an action touches: undefined when it touches none (testing a login),
// null when the referenced row isn't visible to this person.
async function workspaceOf(supabase: Awaited<ReturnType<typeof createClient>>, body: Body): Promise<string | null | undefined> {
  if ("orgId" in body) return typeof body.orgId === "string" ? body.orgId : null;
  if (body.action === "preview") {
    const { data } = await supabase.from("connections").select("org_id").eq("id", body.connectionId).maybeSingle();
    return data?.org_id ?? null;
  }
  if (body.action === "sync") {
    const { data } = await supabase.from("datasets").select("org_id").eq("id", body.datasetId).maybeSingle();
    return data?.org_id ?? null;
  }
  return undefined;
}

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

  // Trying credentials and hosts is limited harder than running saved sources.
  const bucket: Bucket = ["test", "save-connection", "preview", "sheet-tabs", "app-test", "app-save"].includes(body.action)
    ? "connectorTest"
    : "connectorRun";
  if (!(await withinLimit(supabase, bucket))) return Response.json({ error: RATE_LIMITED }, { status: 429 });

  // Everything that reads or saves workspace data needs edit rights in that workspace.
  const orgId = await workspaceOf(supabase, body);
  if (orgId === null) return Response.json({ error: "Not found." }, { status: 404 });
  if (orgId) {
    const { data: canEdit } = await supabase.rpc("can_edit_org", { p_org_id: orgId });
    if (!canEdit) return Response.json({ error: "Viewers can't do this. Ask an owner or admin for edit access." }, { status: 403 });
  }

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
        const data = await runSelect(await loadDb(supabase, body.connectionId, orgId!), body.query, 20);
        return Response.json({ columns: data.columns, rows: data.rows.map((r) => r.map(display)) });
      }

      case "sheet-tabs": {
        return Response.json({ tabs: await listSheetTabs(body.url) });
      }

      case "import-sheet": {
        const url = body.url.trim();
        const tabs = (Array.isArray(body.tabs) ? body.tabs : [])
          .filter((t) => /^\d{1,12}$/.test(String(t?.gid)) && typeof t?.name === "string")
          .slice(0, 20)
          .map((t) => ({ gid: String(t.gid), name: t.name.slice(0, 100) }));
        if (!tabs.length) throw new Error("Pick at least one tab.");
        // One report for all tabs, or one report per tab.
        const groups = body.combine || tabs.length === 1 ? [tabs] : tabs.map((t) => [t]);
        const ids: string[] = [];
        for (const group of groups) {
          const { csv, hash } = await fetchSheetSource(url, group);
          const label = group.length === 1 ? group[0].name : `${group.length} tabs`;
          const base = body.name?.trim();
          ids.push(
            await saveCsvDataset(supabase, {
              orgId: body.orgId,
              name: (base ? (groups.length > 1 ? `${base} · ${label}` : base) : label).slice(0, 200),
              csv,
              source: { kind: "gsheet", url, tabs: group, hash },
            }),
          );
        }
        return Response.json({ datasetIds: ids });
      }

      case "import-db": {
        const data = await runSelect(await loadDb(supabase, body.connectionId, body.orgId), body.query);
        const id = await saveCsvDataset(supabase, {
          orgId: body.orgId,
          name: (body.name?.trim() || "Database query").slice(0, 200),
          csv: tableToCsv(data),
          source: { kind: "database", connectionId: body.connectionId, query: body.query, hash: fingerprint(tableToCsv(data)) },
        });
        return Response.json({ datasetId: id, truncated: data.truncated });
      }

      case "app-test": {
        const { app, config, secrets } = cleanApp(body.app, body.config, body.secrets);
        const info = appInfo(app)!;
        const sample = await fetchApp(app, config, secrets, info.resources[0].id, { test: true });
        return Response.json({ ok: true, rows: sample.rows.length });
      }

      case "app-save": {
        const { app, config, secrets } = cleanApp(body.app, body.config, body.secrets);
        const info = appInfo(app)!;
        await fetchApp(app, config, secrets, info.resources[0].id, { test: true });
        const { data, error } = await supabase
          .from("app_connections")
          .insert({ org_id: body.orgId, app, name: (body.name?.trim() || info.name).slice(0, 80), config, secret_encrypted: encryptSecret(JSON.stringify(secrets)) })
          .select("id, app, name")
          .single();
        if (error || !data) throw new Error(error?.message ?? "Couldn't save the connection.");
        return Response.json({ connection: data });
      }

      case "app-import": {
        const { data: conn } = await supabase.from("app_connections").select("app, name").eq("id", body.connectionId).maybeSingle();
        if (!conn) return Response.json({ error: "Connection not found." }, { status: 404 });
        const info = appInfo(conn.app);
        const resource = info?.resources.find((r) => r.id === body.resource);
        if (!info || !resource) return Response.json({ error: "Choose what to import." }, { status: 400 });
        const csv = await appCsv(supabase, body.connectionId, resource.id, body.orgId);
        const id = await saveCsvDataset(supabase, {
          orgId: body.orgId,
          name: (body.name?.trim() || `${info.name} ${resource.label}`).slice(0, 200),
          csv,
          source: { kind: "app", app: info.id, connectionId: body.connectionId, resource: resource.id, hash: fingerprint(csv) },
        });
        return Response.json({ datasetId: id });
      }

      case "join": {
        if (body.leftId === body.rightId) return Response.json({ error: "Pick two different reports." }, { status: 400 });
        const how = body.how === "inner" ? "inner" : "left";
        const spec = { leftId: body.leftId, rightId: body.rightId, leftKey: body.leftKey, rightKey: body.rightKey, how } as const;
        const joined = await joinReports(supabase, spec, body.orgId);
        if (!joined.matched) return Response.json({ error: "No rows matched. Check that the two columns hold the same IDs or names." }, { status: 400 });
        const id = await saveCsvDataset(supabase, {
          orgId: body.orgId,
          name: (body.name?.trim() || "Joined report").slice(0, 200),
          csv: joined.csv,
          source: { kind: "join", ...spec, hash: fingerprint(joined.csv) },
        });
        return Response.json({ datasetId: id, matched: joined.matched, unmatched: joined.unmatched, truncated: joined.truncated });
      }

      case "sync": {
        const { changed } = await syncDataset(supabase, body.datasetId);
        return Response.json({ ok: true, changed });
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

// Keeps only the fields the app declares, as trimmed strings.
function cleanApp(app: unknown, config: unknown, secrets: unknown) {
  const info = appInfo(String(app));
  if (!info) throw new Error("Choose an app.");
  const pick = (src: unknown, secret: boolean) =>
    Object.fromEntries(
      info.fields
        .filter((f) => Boolean(f.secret) === secret)
        .map((f) => [f.key, String((src as Record<string, unknown> | null)?.[f.key] ?? "").trim().slice(0, f.multiline ? 10_000 : 500)])
        .filter(([, v]) => v),
    ) as Record<string, string>;
  return { app: info.id as AppId, config: pick(config, false), secrets: pick(secrets, true) };
}
