"use client";

import { ArrowLeftRightIcon, CalendarIcon, FilterIcon, XIcon } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { toDate } from "@/lib/datasets/analyze";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { useTable, type DatasetRef } from "@/lib/datasets/use-table";
import type { CompareMode, Filter } from "@/lib/query/engine";

export type ReportFilters = { from: string; to: string; categories: Record<string, string>; compare?: CompareMode };

export const EMPTY_FILTERS: ReportFilters = { from: "", to: "", categories: {} };

const COMPARE_TEXT: Record<CompareMode, string> = {
  "prev-month": "Month vs previous month",
  "last-year-month": "Month vs same month last year",
  "prev-period": "Range vs previous period",
  "last-year-period": "Range vs same dates last year",
};

// Converts the bar's state into engine filters applied to every widget and the AI.
export function toEngineFilters(f: ReportFilters, dateField: string | null): Filter[] {
  const out: Filter[] = [];
  if (dateField && f.from) out.push({ field: dateField, op: "gte", value: f.from });
  if (dateField && f.to) out.push({ field: dateField, op: "lte", value: f.to });
  for (const [field, value] of Object.entries(f.categories)) if (value) out.push({ field, op: "eq", value });
  return out;
}

export function FilterBar({
  dataset,
  columns,
  dateField,
  value,
  onChange,
  children,
}: {
  dataset: DatasetRef;
  columns: ColumnInfo[];
  dateField: string | null;
  value: ReportFilters;
  onChange: (next: ReportFilters) => void;
  // Extra controls at the end of the bar (saved views).
  children?: React.ReactNode;
}) {
  const state = useTable(dataset);
  const dims = useMemo(
    () => columns.filter((c) => (c.type === "text" || c.type === "boolean") && c.uniqueCount >= 2 && c.uniqueCount <= 30).slice(0, 3),
    [columns],
  );

  // Distinct values per dimension and the data's date range, from the full table.
  const { options, range } = useMemo(() => {
    if (state.status !== "ready") return { options: {} as Record<string, string[]>, range: null };
    const index = new Map(state.table.columns.map((c, i) => [c.name, i]));
    const options: Record<string, string[]> = {};
    for (const d of dims) {
      const i = index.get(d.name)!;
      options[d.name] = [...new Set(state.table.rows.map((r) => r[i]).filter((v) => v !== null).map(String))].sort();
    }
    let range: { min: string; max: string } | null = null;
    if (dateField) {
      const i = index.get(dateField)!;
      for (const r of state.table.rows) {
        const d = toDate(r[i] ?? null);
        if (!d) continue;
        const iso = d.toISOString().slice(0, 10);
        if (!range) range = { min: iso, max: iso };
        else if (iso < range.min) range.min = iso;
        else if (iso > range.max) range.max = iso;
      }
    }
    return { options, range };
  }, [state, dims, dateField]);

  const active = Boolean(value.from || value.to || Object.values(value.categories).some(Boolean));

  function preset(months: number | "all" | "year") {
    if (!range || months === "all") return onChange({ ...value, from: "", to: "" });
    const end = new Date(`${range.max}T00:00:00Z`);
    const start =
      months === "year"
        ? new Date(Date.UTC(end.getUTCFullYear(), 0, 1))
        : new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - (months - 1), 1));
    onChange({ ...value, from: start.toISOString().slice(0, 10), to: range.max });
  }

  if (!dateField && !dims.length && !children) return null;
  const hasRange = Boolean(value.from || value.to);
  const compare = value.compare ?? "prev-month";
  // Range comparisons only make sense with a date range picked.
  const compareModes = (Object.keys(COMPARE_TEXT) as CompareMode[]).filter((m) => hasRange || !m.endsWith("period"));

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card px-3 py-2 shadow-card">
      <FilterIcon className="size-4 text-muted-foreground" aria-hidden="true" />
      {dateField && (
        <div className="flex flex-wrap items-center gap-1.5">
          <CalendarIcon className="size-4 text-muted-foreground" aria-hidden="true" />
          <NativeSelect
            aria-label="Date range"
            className="w-36"
            value=""
            onChange={(e) => preset(e.target.value === "all" || e.target.value === "year" ? e.target.value : Number(e.target.value))}
          >
            <option value="" disabled>
              {value.from || value.to ? "Custom range" : "All time"}
            </option>
            <option value="all">All time</option>
            <option value="1">Latest month</option>
            <option value="3">Last 3 months</option>
            <option value="6">Last 6 months</option>
            <option value="year">Latest year</option>
          </NativeSelect>
          <input
            type="date"
            aria-label="From date"
            min={range?.min}
            max={range?.max}
            value={value.from}
            onChange={(e) => onChange({ ...value, from: e.target.value })}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm shadow-card"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <input
            type="date"
            aria-label="To date"
            min={range?.min}
            max={range?.max}
            value={value.to}
            onChange={(e) => onChange({ ...value, to: e.target.value })}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm shadow-card"
          />
        </div>
      )}
      {dims.map((d) => (
        <NativeSelect
          key={d.name}
          aria-label={d.name}
          className="w-40"
          value={value.categories[d.name] ?? ""}
          onChange={(e) => onChange({ ...value, categories: { ...value.categories, [d.name]: e.target.value } })}
        >
          <option value="">{d.name}: All</option>
          {(options[d.name] ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </NativeSelect>
      ))}
      {dateField && (
        <div className="flex items-center gap-1.5">
          <ArrowLeftRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />
          <NativeSelect
            aria-label="KPI comparison"
            title="What the % change on KPI cards compares"
            className="w-60"
            value={compareModes.includes(compare) ? compare : "prev-month"}
            onChange={(e) => onChange({ ...value, compare: e.target.value as CompareMode })}
          >
            {compareModes.map((m) => (
              <option key={m} value={m}>
                {COMPARE_TEXT[m]}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      {active && (
        <Button variant="ghost" size="sm" onClick={() => onChange({ ...EMPTY_FILTERS, compare: value.compare })}>
          <XIcon />
          Clear
        </Button>
      )}
      {children && <div className="ml-auto">{children}</div>}
    </div>
  );
}
