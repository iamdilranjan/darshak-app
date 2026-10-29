"use client";

import { ArrowRightIcon, ChevronLeftIcon, Loader2Icon, MergeIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { useDialogOpen, type SourceDialogProps } from "@/components/connectors/source-dialog-state";
import { CreatingReport, FieldBlock, SOURCE_DIALOG_CLASS, SourceError, SourceFooter, SourceHeader } from "@/components/connectors/source-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { suggestKeys, type JoinHow } from "@/lib/datasets/join";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type ReportOption = { id: string; name: string; columns: string[] };

// Pick two reports → Match a column in each → Create one report with both.
export function JoinDialog({ orgId, trigger, ...control }: { orgId: string } & SourceDialogProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useDialogOpen(control);
  const [reports, setReports] = useState<ReportOption[] | null>(null);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [keys, setKeys] = useState<{ leftKey: string; rightKey: string } | null>(null);
  const [how, setHow] = useState<JoinHow>("left");
  const [name, setName] = useState("");
  const [stage, setStage] = useState<0 | 1 | 2 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const left = reports?.find((r) => r.id === leftId);
  const right = reports?.find((r) => r.id === rightId);
  const step = stage !== null ? 2 : keys ? 1 : 0;
  const busy = stage !== null;

  useEffect(() => {
    if (!open || reports) return;
    supabase
      .from("datasets")
      .select("id, name, columns")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .then(({ data }) =>
        setReports((data ?? []).map((d) => ({ id: d.id, name: d.name, columns: (d.columns as unknown as ColumnInfo[]).map((c) => c.name) }))),
      );
  }, [open, reports, supabase, orgId]);

  function reset() {
    setKeys(null);
    setStage(null);
    setError(null);
  }

  function next() {
    if (!left || !right) return;
    setKeys(suggestKeys(left.columns, right.columns) ?? { leftKey: left.columns[0], rightKey: right.columns[0] });
    setName(`${left.name} + ${right.name}`.slice(0, 200));
  }

  async function create() {
    if (!keys) return;
    setError(null);
    setStage(0);
    const timers = [setTimeout(() => setStage(1), 1200), setTimeout(() => setStage(2), 2400)];
    try {
      const res = await fetch("/api/connectors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join", orgId, leftId, rightId, ...keys, how, name }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Couldn't join the reports.");
      router.push(`/app/reports/${body.datasetId}`);
      router.refresh();
      setOpen(false);
      reset();
      setLeftId("");
      setRightId("");
    } catch (e) {
      setStage(null);
      setError(e instanceof Error ? e.message : "Couldn't join the reports.");
    } finally {
      timers.forEach(clearTimeout);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (busy) return;
        setOpen(o);
        if (!o) reset();
      }}
    >
      {trigger !== null && (
        <DialogTrigger render={trigger ?? <Button variant="outline" />}>
          <MergeIcon />
          Join reports
        </DialogTrigger>
      )}
      <DialogContent className={SOURCE_DIALOG_CLASS}>
        <SourceHeader
          source="join"
          step={step}
          onBack={control.onBack}
          busy={busy}
          description={
            step === 0
              ? "Combine two reports that share a column — for example Sales and Products by Product ID. Like VLOOKUP, but for whole files."
              : "Choose the column that links the two. The new report updates when either report changes."
          }
        />

        {stage !== null ? (
          <CreatingReport stage={stage} />
        ) : !keys ? (
          !reports ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
              Loading your reports…
            </p>
          ) : reports.length < 2 ? (
            <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">You need at least two reports to join. Add another file or sheet first.</p>
          ) : (
            <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
              <FieldBlock label="Main report (every row is kept)">
                <NativeSelect value={leftId} onChange={(e) => setLeftId(e.target.value)}>
                  <option value="">Choose a report…</option>
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </NativeSelect>
              </FieldBlock>
              <ArrowRightIcon className="mb-2.5 hidden size-4 text-muted-foreground sm:block" />
              <FieldBlock label="Add details from">
                <NativeSelect value={rightId} onChange={(e) => setRightId(e.target.value)}>
                  <option value="">Choose a report…</option>
                  {reports
                    .filter((r) => r.id !== leftId)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                </NativeSelect>
              </FieldBlock>
            </div>
          )
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldBlock label={`Column in ${left?.name}`}>
                <NativeSelect value={keys.leftKey} onChange={(e) => setKeys({ ...keys, leftKey: e.target.value })}>
                  {left?.columns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </NativeSelect>
              </FieldBlock>
              <FieldBlock label={`Matches column in ${right?.name}`}>
                <NativeSelect value={keys.rightKey} onChange={(e) => setKeys({ ...keys, rightKey: e.target.value })}>
                  {right?.columns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </NativeSelect>
              </FieldBlock>
            </div>
            <FieldBlock label="Rows without a match">
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { value: "left" as const, title: "Keep them", text: `Every row of ${left?.name} stays; missing details are blank.` },
                  { value: "inner" as const, title: "Leave them out", text: "Only rows found in both reports." },
                ].map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setHow(o.value)}
                    aria-pressed={how === o.value}
                    className={cn(
                      "rounded-md border p-3 text-left text-sm transition-colors",
                      how === o.value ? "border-primary bg-accent/40" : "border-border hover:border-primary/40",
                    )}
                  >
                    <span className="font-medium text-foreground">{o.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{o.text}</span>
                  </button>
                ))}
              </div>
            </FieldBlock>
            <FieldBlock label="Report name">
              <Input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
            </FieldBlock>
          </div>
        )}

        <SourceError message={error} />

        {stage === null && (
          <SourceFooter
            secondary={
              keys && (
                <Button variant="ghost" onClick={reset}>
                  <ChevronLeftIcon />
                  Back
                </Button>
              )
            }
            primary={
              keys ? (
                <Button onClick={create}>Create report</Button>
              ) : (
                <Button onClick={next} disabled={!left || !right}>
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
