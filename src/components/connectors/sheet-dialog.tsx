"use client";

import { ChevronLeftIcon, Loader2Icon, SearchIcon, SheetIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { BackToSources, useDialogOpen, type SourceDialogProps } from "@/components/connectors/source-dialog-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sheetExportUrl, type SheetTab } from "@/lib/connectors/rules";
import { cn } from "@/lib/utils";

async function call<T>(body: object): Promise<T> {
  const res = await fetch("/api/connectors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Request failed.");
  return json as T;
}

// Link → pick tabs → import (one report per tab, or all tabs combined).
export function SheetDialog({ orgId, trigger, ...control }: { orgId: string } & SourceDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useDialogOpen(control);
  const [url, setUrl] = useState("");
  const [tabs, setTabs] = useState<SheetTab[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [combine, setCombine] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<null | "tabs" | "import">(null);
  const [error, setError] = useState<string | null>(null);
  const valid = Boolean(sheetExportUrl(url));

  function reset() {
    setTabs(null);
    setSelected([]);
    setCombine(false);
    setError(null);
  }

  async function findTabs(event: React.FormEvent) {
    event.preventDefault();
    setBusy("tabs");
    setError(null);
    try {
      const { tabs: found } = await call<{ tabs: SheetTab[] }>({ action: "sheet-tabs", url });
      setTabs(found);
      // Pre-select the tab the link was opened on.
      const gid = /gid=(\d+)/.exec(url)?.[1];
      setSelected([found.find((t) => t.gid === gid)?.gid ?? found[0].gid]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read the sheet.");
    } finally {
      setBusy(null);
    }
  }

  async function importTabs() {
    setBusy("import");
    setError(null);
    try {
      const chosen = (tabs ?? []).filter((t) => selected.includes(t.gid));
      const { datasetIds } = await call<{ datasetIds: string[] }>({ action: "import-sheet", orgId, url, tabs: chosen, combine, name });
      if (datasetIds.length === 1) router.push(`/app/reports/${datasetIds[0]}`);
      else {
        setOpen(false);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed.");
      setBusy(null);
    }
  }

  const toggle = (gid: string) => setSelected((s) => (s.includes(gid) ? s.filter((g) => g !== gid) : [...s, gid]));
  const many = selected.length > 1;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) reset();
      }}
    >
      {trigger !== null && (
        <DialogTrigger render={trigger ?? <Button variant="outline" />}>
          <SheetIcon className="text-[#179F14]" />
          Google Sheets
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <BackToSources onBack={control.onBack} disabled={!!busy} />
          <DialogTitle>Import from Google Sheets</DialogTitle>
          <DialogDescription>
            Paste the sheet&apos;s link, then choose which tabs to bring in. The sheet must be shared as{" "}
            <strong>Anyone with the link → Viewer</strong>. Reports stay live: they refresh from the sheet automatically.
          </DialogDescription>
        </DialogHeader>

        {!tabs ? (
          <form onSubmit={findTabs} className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="sheet-url">Sheet link</Label>
              <Input
                id="sheet-url"
                required
                autoFocus
                placeholder="https://docs.google.com/spreadsheets/d/…"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              {url && !valid && <p className="text-xs text-destructive">Paste a docs.google.com/spreadsheets link.</p>}
            </div>
            {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="submit" disabled={!valid || !!busy}>
                {busy === "tabs" ? <Loader2Icon className="animate-spin" /> : <SearchIcon />}
                Find tabs
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label>Tabs ({tabs.length})</Label>
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline"
                  onClick={() => setSelected(selected.length === tabs.length ? [] : tabs.map((t) => t.gid))}
                >
                  {selected.length === tabs.length ? "Clear" : "Select all"}
                </button>
              </div>
              <ul className="flex max-h-60 flex-col divide-y divide-border overflow-y-auto rounded-md border border-border">
                {tabs.map((t) => (
                  <li key={t.gid}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-muted/50",
                        selected.includes(t.gid) && "bg-accent/40",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(t.gid)}
                        onChange={() => toggle(t.gid)}
                        className="size-4 accent-[var(--primary)]"
                      />
                      <SheetIcon className="size-4 text-[#179F14]" />
                      <span className="min-w-0 flex-1 truncate">{t.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            {many && (
              <div className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm">
                <label className="flex cursor-pointer items-start gap-2">
                  <input type="radio" name="combine" checked={!combine} onChange={() => setCombine(false)} className="mt-0.5 accent-[var(--primary)]" />
                  <span>
                    <span className="font-medium">A separate report for each tab</span>
                    <span className="block text-xs text-muted-foreground">Best when tabs hold different kinds of data.</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2">
                  <input type="radio" name="combine" checked={combine} onChange={() => setCombine(true)} className="mt-0.5 accent-[var(--primary)]" />
                  <span>
                    <span className="font-medium">Combine into one report</span>
                    <span className="block text-xs text-muted-foreground">
                      For tabs with the same columns (e.g. one tab per month). Adds a &ldquo;Sheet tab&rdquo; column.
                    </span>
                  </span>
                </label>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="sheet-name">Report name {many && !combine ? "prefix" : ""}</Label>
              <Input
                id="sheet-name"
                maxLength={200}
                placeholder={many && !combine ? "Optional — tab names are added" : "Defaults to the tab name"}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

            <DialogFooter>
              <Button variant="ghost" onClick={reset} disabled={!!busy}>
                <ChevronLeftIcon />
                Back
              </Button>
              <Button onClick={importTabs} disabled={!selected.length || !!busy}>
                {busy === "import" && <Loader2Icon className="animate-spin" />}
                {busy === "import"
                  ? "Importing…"
                  : many && !combine
                    ? `Import ${selected.length} reports`
                    : "Import"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
