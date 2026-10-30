"use client";

import { AlertTriangleIcon, CheckCircle2Icon, ExternalLinkIcon, PlugZapIcon, SearchIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { deleteAppConnection, deleteConnection } from "@/app/app/actions";
import { ActionButton, SyncNowButton } from "@/components/app/action-button";
import { EmptyState } from "@/components/app/page-header";
import { AppDialog } from "@/components/connectors/app-dialog";
import { BrandLogo } from "@/components/connectors/brand-logo";
import { DatabaseDialog } from "@/components/connectors/database-dialog";
import { JoinDialog } from "@/components/connectors/join-dialog";
import { SheetDialog } from "@/components/connectors/sheet-dialog";
import { Input } from "@/components/ui/input";
import { APPS, type AppId } from "@/lib/connectors/apps/catalog";
import { cn } from "@/lib/utils";

export type LiveItem = {
  id: string;
  name: string;
  brand: string;
  source: string;
  detail: string;
  synced: string;
  status: "live" | "stale" | "never";
};

export type AccountItem = {
  id: string;
  type: "app" | "database";
  brand: string;
  name: string;
  service: string;
  detail: string;
  added: string;
  usedBy: { id: string; name: string }[];
  canDelete: boolean;
};

type Opening = { kind: "sheet" | "database" | "join" } | { kind: "app"; app: AppId } | null;

// Everything a workspace can connect, in one gallery. Clicking opens that source's steps directly.
const GALLERY: { key: string; brand: string; name: string; text: string; open: Exclude<Opening, null>; counts: string[] }[] = [
  { key: "gsheet", brand: "gsheet", name: "Google Sheets", text: "Pick tabs from a shared sheet.", open: { kind: "sheet" }, counts: [] },
  { key: "database", brand: "postgres", name: "PostgreSQL / MySQL", text: "Read-only SELECT queries.", open: { kind: "database" }, counts: ["postgres", "mysql"] },
  ...APPS.map((a) => ({ key: a.id, brand: a.id, name: a.name, text: a.blurb, open: { kind: "app" as const, app: a.id }, counts: [a.id] })),
  { key: "join", brand: "join", name: "Join two reports", text: "Combine reports on a shared column.", open: { kind: "join" }, counts: [] },
];

const STATUS = {
  live: { label: "Live", className: "bg-[#E8F9E8] text-[#146E12]", dot: "bg-[#179F14]" },
  stale: { label: "Not synced lately", className: "bg-[#FFF6E6] text-[#8A5700]", dot: "bg-[#D98900]" },
  never: { label: "Never synced", className: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
};

export function ConnectionsBoard({
  orgId,
  live,
  accounts,
  canEdit,
}: {
  orgId: string;
  live: LiveItem[];
  accounts: AccountItem[];
  canEdit: boolean;
}) {
  const [tab, setTab] = useState<"live" | "accounts">("live");
  const [query, setQuery] = useState("");
  const [opening, setOpening] = useState<Opening>(null);
  const q = query.trim().toLowerCase();
  const attention = live.filter((l) => l.status !== "live").length;
  const shownLive = q ? live.filter((l) => `${l.name} ${l.source} ${l.detail}`.toLowerCase().includes(q)) : live;
  const shownAccounts = q ? accounts.filter((a) => `${a.name} ${a.service} ${a.detail}`.toLowerCase().includes(q)) : accounts;
  const close = (o: boolean) => !o && setOpening(null);

  return (
    <>
      {/* At a glance */}
      <section className="grid grid-cols-3 gap-3">
        {[
          { label: "Live reports", value: live.length, note: "refresh from their source" },
          { label: "Connected accounts", value: accounts.length, note: "apps and databases" },
          { label: "Need attention", value: attention, note: attention ? "not synced in 2 days" : "all up to date", warn: attention > 0 },
        ].map((s) => (
          <div key={s.label} className="flex flex-col gap-0.5 rounded-md border border-border bg-card p-3.5 shadow-card">
            <span className="text-xs font-medium text-muted-foreground">{s.label}</span>
            <span className={cn("text-2xl font-bold tracking-tight tabular-nums", s.warn ? "text-[#A86A00]" : "text-foreground")}>{s.value}</span>
            <span className="truncate text-[11px] text-muted-foreground">{s.note}</span>
          </div>
        ))}
      </section>

      {/* Connect gallery */}
      {canEdit && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-foreground">Connect a source</h2>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
            {GALLERY.map((g) => {
              const connected = accounts.filter((a) => g.counts.includes(a.brand)).length;
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setOpening(g.open)}
                  className="group flex items-center gap-2.5 rounded-md border border-border bg-card p-2.5 text-left shadow-card transition-all hover:-translate-y-px hover:border-primary/40 hover:shadow-card-lg sm:gap-3 sm:p-3"
                >
                  <BrandLogo brand={g.brand} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px] leading-tight font-semibold text-foreground sm:text-sm">
                      {g.name}
                      {connected > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#E8F9E8] px-1.5 py-0.5 text-[10px] font-medium text-[#146E12]">
                          <CheckCircle2Icon className="size-3" />
                          {connected}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 hidden truncate text-xs text-muted-foreground sm:block">{g.text}</span>
                  </span>
                  <span className="hidden text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100 lg:inline">Connect</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Lists */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Connections" className="inline-flex rounded-md border border-border bg-muted/50 p-0.5">
            {(
              [
                ["live", `Live reports (${live.length})`],
                ["accounts", `Accounts (${accounts.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "rounded px-3 py-1.5 text-sm font-medium transition-colors",
                  tab === id ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {(live.length > 4 || accounts.length > 4) && (
            <div className="relative w-full sm:w-60">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search connections" className="pl-8" />
            </div>
          )}
        </div>

        {tab === "live" ? (
          shownLive.length === 0 ? (
            <EmptyState
              icon={PlugZapIcon}
              title={q ? "Nothing matches" : "No live reports yet"}
              text={q ? "Try another search." : "Connect a sheet, database or app above. Its report keeps itself up to date."}
            />
          ) : (
            <ul className="overflow-hidden rounded-md border border-border bg-card shadow-card">
              {shownLive.map((l) => {
                const s = STATUS[l.status];
                return (
                  <li key={l.id} className="flex flex-wrap items-center gap-3 border-b border-border p-3 last:border-0 hover:bg-muted/30">
                    <BrandLogo brand={l.brand} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/app/reports/${l.id}`} className="block truncate text-sm font-medium text-foreground hover:text-primary">
                        {l.name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {l.source}
                        {l.detail ? ` · ${l.detail}` : ""}
                      </p>
                    </div>
                    {/* On phones the status and Sync move to their own line so the name has room. */}
                    <div className="flex w-full items-center justify-between gap-3 pl-11 sm:w-auto sm:pl-0">
                      <div className="flex items-center gap-2 sm:flex-col sm:items-end sm:gap-0.5">
                        <span className={cn("inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", s.className)}>
                          {l.status === "stale" ? <AlertTriangleIcon className="size-3" /> : <span className={cn("size-1.5 rounded-full", s.dot)} />}
                          {s.label}
                        </span>
                        <span className="text-[11px] whitespace-nowrap text-muted-foreground">{l.synced}</span>
                      </div>
                      {canEdit && <SyncNowButton datasetId={l.id} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : shownAccounts.length === 0 ? (
          <EmptyState
            icon={PlugZapIcon}
            title={q ? "Nothing matches" : "No connected accounts"}
            text={q ? "Try another search." : "Databases and apps you connect are saved here so you can reuse them for more reports."}
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {shownAccounts.map((a) => (
              <li key={`${a.type}-${a.id}`} className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
                <div className="flex items-start gap-3">
                  <BrandLogo brand={a.brand} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{a.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {a.service} · {a.detail}
                    </p>
                  </div>
                  {a.canDelete && (
                    <ActionButton
                      variant="ghost"
                      size="icon"
                      run={() => (a.type === "app" ? deleteAppConnection(a.id) : deleteConnection(a.id))}
                      confirm={{
                        title: `Disconnect “${a.name}”?`,
                        text: a.usedBy.length
                          ? `${a.usedBy.length} report${a.usedBy.length > 1 ? "s" : ""} keep their data but stop syncing.`
                          : "The saved keys are removed from Darshak.",
                        action: "Disconnect",
                      }}
                    >
                      <Trash2Icon />
                      <span className="sr-only">Disconnect {a.name}</span>
                    </ActionButton>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3 text-xs">
                  {a.usedBy.length ? (
                    <>
                      <span className="text-muted-foreground">Used by</span>
                      {a.usedBy.slice(0, 3).map((r) => (
                        <Link key={r.id} href={`/app/reports/${r.id}`} className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-medium text-foreground hover:text-primary">
                          {r.name}
                          <ExternalLinkIcon className="size-3 opacity-60" />
                        </Link>
                      ))}
                      {a.usedBy.length > 3 && <span className="text-muted-foreground">+{a.usedBy.length - 3} more</span>}
                    </>
                  ) : (
                    <span className="text-muted-foreground">Not used by a report yet</span>
                  )}
                  <span className="ml-auto text-muted-foreground">Added {a.added}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] text-muted-foreground">Keys and passwords are stored encrypted and never shown again. Darshak only reads data.</p>
      </section>

      <SheetDialog orgId={orgId} trigger={null} open={opening?.kind === "sheet"} onOpenChange={close} />
      <DatabaseDialog orgId={orgId} trigger={null} open={opening?.kind === "database"} onOpenChange={close} />
      <JoinDialog orgId={orgId} trigger={null} open={opening?.kind === "join"} onOpenChange={close} />
      {opening?.kind === "app" && <AppDialog key={opening.app} orgId={orgId} trigger={null} initialApp={opening.app} open onOpenChange={close} />}
    </>
  );
}
