"use client";

import { Loader2Icon, RefreshCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

// Re-fetches a connected report's data (Google Sheet or database query).
export function SyncButton({ datasetId, kind, syncedAt }: { datasetId: string; kind: "gsheet" | "database"; syncedAt: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sync() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/connectors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sync", datasetId }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Sync failed.");
    router.refresh();
  }

  const source = kind === "gsheet" ? "Google Sheet" : "database";
  const when = syncedAt
    ? new Date(syncedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : null;

  return (
    <div className="flex flex-col items-end">
      <Button variant="outline" onClick={sync} disabled={busy} title={when ? `Last synced from ${source}: ${when}` : `Sync from ${source}`}>
        {busy ? <Loader2Icon className="animate-spin" /> : <RefreshCwIcon />}
        {busy ? "Syncing…" : "Sync"}
      </Button>
      {error && <p className="mt-1 max-w-64 text-right text-xs text-destructive">{error}</p>}
    </div>
  );
}
