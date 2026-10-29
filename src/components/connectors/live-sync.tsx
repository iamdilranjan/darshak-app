"use client";

import { Loader2Icon, RefreshCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

// Sheets are cheap to re-read; database queries can be heavy, so they refresh less often.
// Apps rate-limit their APIs, so they refresh least often.
const INTERVAL = { gsheet: 5 * 60_000, database: 15 * 60_000, join: 15 * 60_000, app: 30 * 60_000 };
const STALE_ON_OPEN = 2 * 60_000;

// Keeps a connected report fresh while it's open: refreshes when opened (if
// stale), then on an interval while the tab is visible. Only reloads the page
// data when the source actually changed.
export function LiveSync({ datasetId, kind, syncedAt }: { datasetId: string; kind: "gsheet" | "database" | "join" | "app"; syncedAt: string | null }) {
  const router = useRouter();
  const [checkedAt, setCheckedAt] = useState<number | null>(syncedAt ? Date.parse(syncedAt) : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const running = useRef(false);

  const sync = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const res = await fetch("/api/connectors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync", datasetId }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Sync failed.");
      setError(null);
      setCheckedAt(Date.now());
      if (body.changed) router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sync failed.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [datasetId, router]);

  useEffect(() => {
    const stale = !syncedAt || Date.now() - Date.parse(syncedAt) > STALE_ON_OPEN;
    const first = stale ? setTimeout(sync, 300) : undefined;
    const every = setInterval(() => {
      if (document.visibilityState === "visible") sync();
    }, INTERVAL[kind]);
    const clock = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
      clearInterval(clock);
    };
    // syncedAt only matters for the first check when the report opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync, kind]);

  const source = kind === "gsheet" ? "Google Sheet" : kind === "join" ? "joined reports" : kind === "app" ? "the app" : "database";
  return (
    <div className="flex items-center gap-1.5 print:hidden">
      <span
        className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs text-muted-foreground"
        title={error ?? `Refreshes from the ${source} every ${INTERVAL[kind] / 60_000} minutes while open`}
      >
        <span className={error ? "size-2 rounded-full bg-[#D81A1A]" : "relative flex size-2"}>
          {!error && (
            <>
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#179F14] opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-[#179F14]" />
            </>
          )}
        </span>
        <span className="font-medium text-foreground">{error ? "Sync paused" : "Live"}</span>
        <span className="hidden sm:inline">· {busy ? "checking…" : ago(checkedAt, now)}</span>
      </span>
      <Button variant="ghost" size="icon" className="size-8" onClick={sync} disabled={busy} aria-label={`Refresh from ${source} now`} title="Refresh now">
        {busy ? <Loader2Icon className="animate-spin" /> : <RefreshCwIcon />}
      </Button>
    </div>
  );
}

function ago(at: number | null, now: number) {
  if (!at) return "not synced yet";
  const mins = Math.round((now - at) / 60_000);
  if (mins < 1) return "updated just now";
  if (mins < 60) return `updated ${mins} min ago`;
  const hours = Math.round(mins / 60);
  return hours < 24 ? `updated ${hours} h ago` : `updated ${new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
}
