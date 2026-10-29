"use client";

import { CalculatorIcon, Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { formatValue } from "@/components/dashboards/widget-view";
import { IconTile } from "@/components/icon-tile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { toNumber } from "@/lib/datasets/analyze";
import type { Cell, ColumnInfo } from "@/lib/datasets/parse";
import type { Metric, ValueFormat } from "@/lib/query/engine";
import { compileFormula } from "@/lib/query/formula";
import { createClient } from "@/lib/supabase/client";

type SavedMetric = Metric & { id: string };

export function MetricsEditor({
  datasetId,
  orgId,
  columns,
  sampleRow,
  metrics,
}: {
  datasetId: string;
  orgId: string;
  columns: ColumnInfo[];
  sampleRow: Cell[] | undefined;
  metrics: SavedMetric[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [formula, setFormula] = useState("");
  const [format, setFormat] = useState<ValueFormat>("number");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numericColumns = columns.filter((c) => c.type === "integer" || c.type === "number");
  const names = columns.map((c) => c.name);

  // Validate as you type and show the result for the first row.
  const check = useMemo(() => {
    if (!formula.trim()) return null;
    try {
      const f = compileFormula(formula, names);
      const value = sampleRow ? f.evaluate((col) => toNumber(sampleRow[names.indexOf(col)] ?? null)) : null;
      return { ok: true as const, value };
    } catch (e) {
      return { ok: false as const, message: e instanceof Error ? e.message : "Invalid formula." };
    }
  }, [formula, names, sampleRow]);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!check?.ok) return;
    const trimmed = name.trim();
    if (names.includes(trimmed)) {
      setError("A column already has this name. Pick a different one.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: insertError } = await createClient()
      .from("dataset_metrics")
      .insert({ dataset_id: datasetId, org_id: orgId, name: trimmed, formula: formula.trim(), format });
    setBusy(false);
    if (insertError) {
      setError(insertError.code === "23505" ? "A metric with this name already exists." : insertError.message);
      return;
    }
    setName("");
    setFormula("");
    router.refresh();
  }

  async function remove(id: string) {
    await createClient().from("dataset_metrics").delete().eq("id", id);
    router.refresh();
  }

  return (
    <section className="rounded-md border border-border bg-card shadow-card">
      <div className="border-b border-border px-5 py-3.5">
        <h2 className="text-base font-semibold text-foreground">Custom metrics</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Calculated per row from your columns, then usable in any dashboard widget — e.g. Profit = [Revenue] - [Cost].
        </p>
      </div>

      {metrics.length > 0 && (
        <ul className="divide-y divide-border">
          {metrics.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-5 py-3">
              <IconTile icon={CalculatorIcon} tone="indigo" size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">{m.name}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{m.formula}</p>
              </div>
              <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground capitalize sm:inline">
                {m.format}
              </span>
              <Button variant="ghost" size="icon" className="size-8" aria-label={`Delete ${m.name}`} onClick={() => remove(m.id)}>
                <Trash2Icon className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={add} className="flex flex-col gap-3 border-t border-border bg-muted/30 px-5 py-4 first:border-t-0">
        <div className="grid gap-3 sm:grid-cols-[180px_1fr_140px]">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="metric-name" className="text-xs text-muted-foreground">
              Name
            </Label>
            <Input id="metric-name" required maxLength={80} placeholder="Profit" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="metric-formula" className="text-xs text-muted-foreground">
              Formula
            </Label>
            <Input
              id="metric-formula"
              required
              maxLength={500}
              className="font-mono"
              placeholder="[Revenue] - [Cost]"
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="metric-format" className="text-xs text-muted-foreground">
              Format
            </Label>
            <NativeSelect id="metric-format" value={format} onChange={(e) => setFormat(e.target.value as ValueFormat)}>
              <option value="number">Number</option>
              <option value="currency">Currency (₹)</option>
              <option value="percent">Percent</option>
            </NativeSelect>
          </div>
        </div>

        {numericColumns.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            Insert:
            {numericColumns.slice(0, 8).map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setFormula((f) => `${f}${f && !f.endsWith(" ") ? " " : ""}[${c.name}]`)}
                className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-foreground hover:border-primary/50"
              >
                [{c.name}]
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs" aria-live="polite">
            {check === null ? (
              <span className="text-muted-foreground">Use + − × ÷ and ( ). Wrap column names in [brackets].</span>
            ) : check.ok ? (
              <span className="text-[#179F14]">
                ✓ Valid · first row = {formatValue(check.value, format)}
              </span>
            ) : (
              <span className="text-destructive">{check.message}</span>
            )}
          </p>
          <Button type="submit" size="sm" disabled={busy || !name.trim() || !check?.ok}>
            {busy ? <Loader2Icon className="animate-spin" /> : <PlusIcon />}
            Add metric
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </form>
    </section>
  );
}
