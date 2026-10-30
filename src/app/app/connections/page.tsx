import { PlugZapIcon } from "lucide-react";
import { Suspense } from "react";

import { PageHeader, pageClass } from "@/components/app/page-header";
import { ListSkeleton, Loading, PageHeaderSkeleton, StatTilesSkeleton } from "@/components/app/skeletons";
import { AddDataButton } from "@/components/connectors/add-data-button";
import { ConnectionsBoard, type AccountItem, type LiveItem } from "@/components/connectors/connections-board";
import { sourceInfo } from "@/components/connectors/source-info";
import { canEdit, getCurrentUser, getCurrentWorkspace, isManager } from "@/lib/auth";
import { appInfo } from "@/lib/connectors/apps/catalog";
import type { DataSource } from "@/lib/connectors/rules";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Connections — Darshak" };

// Live reports refresh while open and once a day in the background; older than this needs a look.
const STALE_MS = 48 * 60 * 60_000;

const ago = (iso: string | null, now: number) => {
  if (!iso) return "Never synced";
  const mins = Math.round((now - Date.parse(iso)) / 60_000);
  if (mins < 1) return "Synced just now";
  if (mins < 60) return `Synced ${mins} min ago`;
  if (mins < 60 * 24) return `Synced ${Math.round(mins / 60)} h ago`;
  return `Synced ${new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
};
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function ConnectionsPage() {
  return (
    <div className={pageClass}>
      <Suspense fallback={<Loading><PageHeaderSkeleton /><StatTilesSkeleton /><ListSkeleton rows={4} /></Loading>}>
        <Connections />
      </Suspense>
    </div>
  );
}

async function Connections() {
  const [workspace, user] = await Promise.all([getCurrentWorkspace(), getCurrentUser()]);
  const manager = isManager(workspace.role);
  const editor = canEdit(workspace.role);
  const supabase = await createClient();
  const [{ data: dbs }, { data: datasets }, { data: apps }] = await Promise.all([
    supabase
      .from("connections")
      .select("id, name, engine, host, port, database, username, created_at, created_by")
      .eq("org_id", workspace.id)
      .order("created_at", { ascending: false }),
    supabase.from("datasets").select("id, name, source, synced_at").eq("org_id", workspace.id).order("created_at", { ascending: false }),
    supabase.from("app_connections").select("id, app, name, created_at, created_by").eq("org_id", workspace.id).order("created_at", { ascending: false }),
  ]);
  const now = requestTime();

  const sources = (datasets ?? []).map((d) => ({ ...d, source: d.source as unknown as DataSource })).filter((d) => d.source?.kind && d.source.kind !== "upload");
  const dbById = new Map((dbs ?? []).map((c) => [c.id, c]));
  const appById = new Map((apps ?? []).map((a) => [a.id, a]));

  const live: LiveItem[] = sources.map((d) => {
    const s = d.source;
    let brand: string = s.kind;
    let detail = "";
    if (s.kind === "gsheet") detail = s.tabs?.length ? `${s.tabs.length} tab${s.tabs.length > 1 ? "s" : ""}` : "First tab";
    if (s.kind === "database") {
      const c = dbById.get(s.connectionId);
      brand = c?.engine ?? "postgres";
      detail = c?.name ?? "Deleted connection";
    }
    if (s.kind === "app") {
      brand = s.app;
      detail = `${appInfo(s.app)?.resources.find((r) => r.id === s.resource)?.label ?? s.resource} · ${appById.get(s.connectionId)?.name ?? "Deleted connection"}`;
    }
    if (s.kind === "join") detail = `matched on ${s.leftKey}`;
    return {
      id: d.id,
      name: d.name,
      brand,
      source: sourceInfo(s.kind, s.kind === "app" ? s.app : undefined).label,
      detail,
      synced: ago(d.synced_at, now),
      status: !d.synced_at ? "never" : now - Date.parse(d.synced_at) > STALE_MS ? "stale" : "live",
    };
  });

  const usedBy = (kind: "database" | "app", id: string) =>
    sources.filter((d) => d.source.kind === kind && "connectionId" in d.source && d.source.connectionId === id).map((d) => ({ id: d.id, name: d.name }));

  const accounts: AccountItem[] = [
    ...(apps ?? []).map((a) => ({
      id: a.id,
      type: "app" as const,
      brand: a.app,
      name: a.name,
      service: appInfo(a.app)?.name ?? a.app,
      detail: "Read-only",
      added: day(a.created_at),
      usedBy: usedBy("app", a.id),
      canDelete: editor && (manager || a.created_by === user.id),
    })),
    ...(dbs ?? []).map((c) => ({
      id: c.id,
      type: "database" as const,
      brand: c.engine,
      name: c.name,
      service: c.engine === "postgres" ? "PostgreSQL" : "MySQL",
      detail: `${c.username}@${c.host}:${c.port}/${c.database}`,
      added: day(c.created_at),
      usedBy: usedBy("database", c.id),
      canDelete: editor && (manager || c.created_by === user.id),
    })),
  ];

  return (
    <>
      <PageHeader
        icon={PlugZapIcon}
        title="Connections"
        description="Sheets, databases and business apps that keep your reports up to date."
        action={editor ? <AddDataButton orgId={workspace.id} /> : undefined}
      />
      <ConnectionsBoard orgId={workspace.id} live={live} accounts={accounts} canEdit={editor} />
    </>
  );
}

// Request time (this page renders per request).
function requestTime() {
  return Date.now();
}
