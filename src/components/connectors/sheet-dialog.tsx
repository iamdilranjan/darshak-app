"use client";

import { ChevronLeftIcon, Loader2Icon, SheetIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useDialogOpen, type SourceDialogProps } from "@/components/connectors/source-dialog-state";
import {
  CreatingReport,
  FieldBlock,
  SOURCE_DIALOG_CLASS,
  SourceError,
  SourceFooter,
  SourceHeader,
} from "@/components/connectors/source-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { sheetExportUrl, type SheetTab } from "@/lib/connectors/rules";
import { cn } from "@/lib/utils";

async function call<T>(body: object): Promise<T> {
  const res = await fetch("/api/connectors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Request failed.");
  return json as T;
}

// Paste link → Pick tabs → Create report (one per tab, or all tabs combined).
export function SheetDialog({ orgId, trigger, ...control }: { orgId: string } & SourceDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useDialogOpen(control);
  const [url, setUrl] = useState("");
  const [tabs, setTabs] = useState<SheetTab[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [combine, setCombine] = useState(false);
  const [name, setName] = useState("");
  const [finding, setFinding] = useState(false);
  const [stage, setStage] = useState<0 | 1 | 2 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const valid = Boolean(sheetExportUrl(url));
  const busy = finding || stage !== null;
  const step = stage !== null ? 2 : tabs ? 1 : 0;
  const many = selected.length > 1;

  function reset() {
    setTabs(null);
    setSelected([]);
    setCombine(false);
    setStage(null);
    setError(null);
  }

  async function findTabs(event?: React.FormEvent) {
    event?.preventDefault();
    if (!valid) return;
    setFinding(true);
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
      setFinding(false);
    }
  }

  async function create() {
    setError(null);
    setStage(0);
    // The server does all three stages in one request; show them as it goes.
    const timers = [setTimeout(() => setStage(1), 1200), setTimeout(() => setStage(2), 2400)];
    try {
      const chosen = (tabs ?? []).filter((t) => selected.includes(t.gid));
      const { datasetIds } = await call<{ datasetIds: string[] }>({ action: "import-sheet", orgId, url, tabs: chosen, combine, name });
      if (datasetIds.length === 1) router.push(`/app/reports/${datasetIds[0]}`);
      router.refresh();
      setOpen(false);
      reset();
      setUrl("");
      setName("");
    } catch (e) {
      setStage(null);
      setError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      timers.forEach(clearTimeout);
    }
  }

  const toggle = (gid: string) => setSelected((s) => (s.includes(gid) ? s.filter((g) => g !== gid) : [...s, gid]));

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
          <SheetIcon className="text-[#157F12]" />
          Google Sheets
        </DialogTrigger>
      )}
      <DialogContent className={SOURCE_DIALOG_CLASS}>
        <SourceHeader
          source="sheet"
          step={step}
          onBack={control.onBack}
          busy={busy}
          description={
            step === 0 ? (
              <>
                Paste the sheet&apos;s link. It must be shared as <strong>Anyone with the link → Viewer</strong>. Reports stay live
                and refresh from the sheet automatically.
              </>
            ) : (
              "Choose which tabs to bring in. Each tab can be its own report, or tabs with the same columns can be combined."
            )
          }
        />

        {stage !== null ? (
          <CreatingReport stage={stage} />
        ) : !tabs ? (
          <form onSubmit={findTabs}>
            <FieldBlock
              label="Sheet link"
              hint={url && !valid ? <span className="text-destructive">Paste a docs.google.com/spreadsheets link.</span> : undefined}
            >
              <Input
                autoFocus
                placeholder="https://docs.google.com/spreadsheets/d/…"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </FieldBlock>
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <FieldBlock label={`Tabs in this sheet (${tabs.length})`}>
              <ul className="flex max-h-56 flex-col divide-y divide-border overflow-y-auto rounded-md border border-border">
                {tabs.map((t) => (
                  <li key={t.gid}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-muted/50",
                        selected.includes(t.gid) && "bg-accent/40",
                      )}
                    >
                      <input type="checkbox" checked={selected.includes(t.gid)} onChange={() => toggle(t.gid)} className="size-4 accent-[var(--primary)]" />
                      <SheetIcon className="size-4 text-[#157F12]" />
                      <span className="min-w-0 flex-1 truncate">{t.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="w-fit text-xs font-medium text-primary hover:underline"
                onClick={() => setSelected(selected.length === tabs.length ? [] : tabs.map((t) => t.gid))}
              >
                {selected.length === tabs.length ? "Clear selection" : "Select all tabs"}
              </button>
            </FieldBlock>

            {many && (
              <FieldBlock label="How to import">
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { value: false, title: "Separate reports", text: "One report per tab. Best when tabs hold different data." },
                    { value: true, title: "One combined report", text: "For tabs with the same columns, e.g. one per month." },
                  ].map((o) => (
                    <button
                      key={o.title}
                      type="button"
                      onClick={() => setCombine(o.value)}
                      aria-pressed={combine === o.value}
                      className={cn(
                        "rounded-md border p-3 text-left text-sm transition-colors",
                        combine === o.value ? "border-primary bg-accent/40" : "border-border hover:border-primary/40",
                      )}
                    >
                      <span className="font-medium text-foreground">{o.title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{o.text}</span>
                    </button>
                  ))}
                </div>
              </FieldBlock>
            )}

            <FieldBlock label={many && !combine ? "Report name prefix (optional)" : "Report name"}>
              <Input
                maxLength={200}
                placeholder={many && !combine ? "Tab names are added automatically" : "Defaults to the tab name"}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FieldBlock>
          </div>
        )}

        <SourceError message={error} />

        {stage === null && (
          <SourceFooter
            secondary={
              tabs && (
                <Button variant="ghost" onClick={reset} disabled={busy}>
                  <ChevronLeftIcon />
                  Back
                </Button>
              )
            }
            primary={
              tabs ? (
                <Button onClick={create} disabled={!selected.length}>
                  {many && !combine ? `Create ${selected.length} reports` : "Create report"}
                </Button>
              ) : (
                <Button onClick={() => findTabs()} disabled={!valid || busy}>
                  {finding && <Loader2Icon className="animate-spin" />}
                  Continue
                </Button>
              )
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
