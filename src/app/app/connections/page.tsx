import { BlocksIcon, DatabaseIcon, PlugZapIcon, Sheet as SheetIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { deleteAppConnection, deleteConnection } from "@/app/app/actions";
import { appInfo } from "@/lib/connectors/apps/catalog";
import { ActionButton, SyncNowButton } from "@/components/app/action-button";
import { cardClass, EmptyState, PageHeader, pageClass } from "@/components/app/page-header";
import { AddDataButton } from "@/components/connectors/add-data-button";
import { sourceInfo } from "@/components/connectors/source-info";
import { IconTile } from "@/components/icon-tile";
import { canEdit, getCurrentUser, getCurrentWorkspace, isManager } from "@/lib/auth";
import type { DataSource } from "@/lib/connectors/rules";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Connections — Darshak" };

const ago = (iso: string | null) => {
  if (!iso) return "Never synced";
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (mins < 1) return "Synced just now";
  if (mins < 60) return `Synced ${mins} min ago`;
  if (mins < 60 * 24) return `Synced ${Math.round(mins / 60)} h ago`;
  return `Synced ${new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
};

export default function ConnectionsPage() {
  return (
    <div className={pageClass}>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-muted" />}>
        <Connections />
      </Suspense>
    </div>
  );
}

async function Connections() {
  const [workspace, user] = await Promise.all([getCurrentWorkspace(), getCurrentUser()]);
  const canManage = isManager(workspace.role);
  const editor = canEdit(workspace.role);
  const supabase = await createClient();
  const [{ data: connections }, { data: datasets }, { data: apps }] = await Promise.all([
    supabase
      .from("connections")
      .select("id, name, engine, host, port, database, username, ssl_mode, created_at, created_by")
      .eq("org_id", workspace.id)
      .order("created_at", { ascending: false }),
    supabase.from("datasets").select("id, name, source, synced_at").eq("org_id", workspace.id).order("created_at", { ascending: false }),
    supabase.from("app_connections").select("id, app, name, created_at, created_by").eq("org_id", workspace.id).order("created_at", { ascending: false }),
  ]);
  const appNames = new Map((apps ?? []).map((a) => [a.id, a.name]));
  const live = (datasets ?? [])
    .map((d) => ({ ...d, source: d.source as unknown as DataSource }))
    .filter((d) => d.source?.kind && d.source.kind !== "upload");
  const nameOf = new Map((connections ?? []).map((c) => [c.id, c.name]));

  return (
    <>
      <PageHeader
        icon={PlugZapIcon}
        tone="success"
        title="Connections"
        description="Live Google Sheets and databases. Reports from these refresh on their own while open."
        action={editor ? <AddDataButton orgId={workspace.id} /> : undefined}
      />

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-foreground">Live reports ({live.length})</h2>
        {live.length === 0 ? (
          <EmptyState
            icon={SheetIcon}
            title="No live reports yet"
            text="Connect a Google Sheet or a database from Add data. Its report stays in sync with the source."
          />
        ) : (
          <ul className={`${cardClass} divide-y divide-border`}>
            {live.map((d) => {
              const info = sourceInfo(d.source.kind, d.source.kind === "app" ? d.source.app : undefined);
              const detail =
                d.source.kind === "gsheet"
                  ? `${d.source.tabs?.length ? `${d.source.tabs.length} tab${d.source.tabs.length > 1 ? "s" : ""}` : "Google Sheet"}`
                  : d.source.kind === "database"
                    ? (nameOf.get(d.source.connectionId) ?? "Deleted connection")
                    : d.source.kind === "join"
                      ? `on ${d.source.leftKey}`
                      : d.source.kind === "app"
                        ? (appNames.get(d.source.connectionId) ?? "Deleted connection")
                        : "";
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-3 p-3">
                  <IconTile icon={info.icon} tone={info.tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/reports/${d.id}`} className="block truncate text-sm font-medium text-foreground hover:text-primary">
                      {d.name}
                    </Link>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-[#179F14]" />
                      {info.label}{detail ? ` · ${detail}` : ""} · {ago(d.synced_at)}
                    </p>
                  </div>
                  {editor && <SyncNowButton datasetId={d.id} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {(apps?.length ?? 0) > 0 && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Connected apps ({apps!.length})</h2>
            <p className="text-xs text-muted-foreground">Keys are stored encrypted and never shown again.</p>
          </div>
          <ul className={`${cardClass} divide-y divide-border`}>
            {apps!.map((a) => {
              const used = live.filter((d) => d.source.kind === "app" && d.source.connectionId === a.id).length;
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-3 p-3">
                  <IconTile icon={BlocksIcon} tone="secondary" size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{a.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {appInfo(a.app)?.name ?? a.app}
                      {used ? ` · used by ${used} report${used > 1 ? "s" : ""}` : ""}
                    </p>
                  </div>
                  {(canManage || a.created_by === user.id) && (
                    <ActionButton
                      variant="ghost"
                      size="icon"
                      run={deleteAppConnection.bind(null, a.id)}
                      confirm={{
                        title: `Disconnect “${a.name}”?`,
                        text: used ? `${used} report${used > 1 ? "s" : ""} keep their data but stop syncing.` : "The saved keys are removed from Darshak.",
                        action: "Disconnect",
                      }}
                    >
                      <Trash2Icon />
                      <span className="sr-only">Disconnect</span>
                    </ActionButton>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Saved databases ({connections?.length ?? 0})</h2>
          <p className="text-xs text-muted-foreground">Passwords are stored encrypted and never shown again. Use a read-only database user.</p>
        </div>
        {!connections?.length ? (
          <EmptyState icon={DatabaseIcon} title="No saved databases" text="Add data → Database saves a connection here so you can reuse it." />
        ) : (
          <ul className={`${cardClass} divide-y divide-border`}>
            {connections.map((c) => {
              const used = live.filter((d) => d.source.kind === "database" && d.source.connectionId === c.id).length;
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 p-3">
                  <IconTile icon={DatabaseIcon} tone="info" size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{c.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.engine === "postgres" ? "PostgreSQL" : "MySQL"} · {c.username}@{c.host}:{c.port}/{c.database} · SSL {c.ssl_mode}
                      {used ? ` · used by ${used} report${used > 1 ? "s" : ""}` : ""}
                    </p>
                  </div>
                  {(canManage || c.created_by === user.id) && (
                  <ActionButton
                    variant="ghost"
                    size="icon"
                    run={deleteConnection.bind(null, c.id)}
                    confirm={{
                      title: `Delete “${c.name}”?`,
                      text: used
                        ? `${used} report${used > 1 ? "s" : ""} use this connection. They keep their current data but can't sync any more.`
                        : "The saved login is removed from Darshak.",
                      action: "Delete connection",
                    }}
                  >
                    <Trash2Icon />
                    <span className="sr-only">Delete connection</span>
                  </ActionButton>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
