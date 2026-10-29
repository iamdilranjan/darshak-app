"use client";

import { CheckIcon, CopyIcon, Link2Icon, Loader2Icon, Share2Icon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import type { LayoutItem, Widget } from "@/lib/dashboards/types";
import type { Analysis } from "@/lib/datasets/analyze";
import { loadTable, type DatasetRef } from "@/lib/datasets/use-table";
import type { Filter, Metric } from "@/lib/query/engine";
import { buildSnapshot } from "@/lib/reports/share";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

type Share = { id: string; token: string; createdAt: string; expiresAt: string | null };

export function ShareDialog({
  dataset,
  orgId,
  analysis,
  metrics,
  widgets,
  layout,
  filters,
  filterText,
}: {
  dataset: DatasetRef;
  orgId: string;
  analysis: Analysis | null;
  metrics: Metric[];
  widgets: Widget[];
  layout: LayoutItem[];
  filters: Filter[];
  filterText: string;
}) {
  const [shares, setShares] = useState<Share[] | null>(null);
  const [expiry, setExpiry] = useState("30");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const linkFor = (token: string) => `${window.location.origin}/share/${token}`;

  async function load() {
    const { data } = await createClient()
      .from("report_shares")
      .select("id, token, created_at, expires_at")
      .eq("dataset_id", dataset.id)
      .order("created_at", { ascending: false });
    setShares((data ?? []).map((s) => ({ id: s.id, token: s.token, createdAt: s.created_at, expiresAt: s.expires_at })));
  }

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const table = await loadTable(dataset);
      const snapshot = buildSnapshot({ name: dataset.name, table, metrics, analysis, widgets, layout, filters, filterText });
      const expiresAt = expiry === "never" ? null : new Date(Date.now() + Number(expiry) * 86_400_000).toISOString();
      const { data, error: insertError } = await createClient()
        .from("report_shares")
        .insert({ dataset_id: dataset.id, org_id: orgId, snapshot: snapshot as unknown as NonNullable<Json>, expires_at: expiresAt })
        .select("id, token, created_at, expires_at")
        .single();
      if (insertError || !data) throw new Error(insertError?.message ?? "Couldn't create the link.");
      setShares((s) => [{ id: data.id, token: data.token, createdAt: data.created_at, expiresAt: data.expires_at }, ...(s ?? [])]);
      await copy(data.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create the link.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(token: string) {
    try {
      await navigator.clipboard.writeText(linkFor(token));
      setCopied(token);
      setTimeout(() => setCopied((c) => (c === token ? null : c)), 2000);
    } catch {
      // Clipboard can be blocked; the link is still visible to copy by hand.
    }
  }

  async function revoke(id: string) {
    await createClient().from("report_shares").delete().eq("id", id);
    setShares((s) => (s ?? []).filter((x) => x.id !== id));
  }

  return (
    <Dialog onOpenChange={(open) => open && load()}>
      <DialogTrigger render={<Button variant="outline" />}>
        <Share2Icon />
        Share
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share a read-only link</DialogTitle>
          <DialogDescription>
            Anyone with the link sees this report&apos;s summary, KPIs and charts as they look right now
            {filters.length ? " (with your current filters)" : ""} — no login needed. Your raw data file is never shared.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-end gap-2">
          <div className="flex flex-1 flex-col gap-1.5">
            <label htmlFor="share-expiry" className="text-xs text-muted-foreground">
              Link expires
            </label>
            <NativeSelect id="share-expiry" value={expiry} onChange={(e) => setExpiry(e.target.value)}>
              <option value="7">In 7 days</option>
              <option value="30">In 30 days</option>
              <option value="never">Never</option>
            </NativeSelect>
          </div>
          <Button onClick={create} disabled={busy || widgets.length === 0}>
            {busy ? <Loader2Icon className="animate-spin" /> : <Link2Icon />}
            Create link
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}

        {shares === null ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" /> Loading links…
          </p>
        ) : shares.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground">Active links</p>
            {shares.map((s) => {
              const expired = s.expiresAt && new Date(s.expiresAt) < new Date();
              return (
                <div key={s.id} className="flex flex-col gap-1.5 rounded-md border border-border p-2.5">
                  <div className="flex items-center gap-2">
                    <Input readOnly value={linkFor(s.token)} className="h-8 font-mono text-xs" onFocus={(e) => e.target.select()} />
                    <Button variant="outline" size="icon" className="size-8" aria-label="Copy link" onClick={() => copy(s.token)}>
                      {copied === s.token ? <CheckIcon className="size-4 text-[#179F14]" /> : <CopyIcon className="size-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8" aria-label="Revoke link" onClick={() => revoke(s.id)}>
                      <Trash2Icon className="size-4" />
                    </Button>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Snapshot from {new Date(s.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                    {" · "}
                    {expired
                      ? "expired"
                      : s.expiresAt
                        ? `expires ${new Date(s.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
                        : "never expires"}
                  </p>
                </div>
              );
            })}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
