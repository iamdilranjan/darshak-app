"use client";

import {
  BarChart3Icon,
  BarChartHorizontalIcon,
  ChartAreaIcon,
  ChartBarDecreasingIcon,
  ChartPieIcon,
  ChartScatterIcon,
  ChartCandlestickIcon,
  ChartColumnStackedIcon,
  ChartBarBigIcon,
  CircleDotIcon,
  Grid3x3Icon,
  ChartNoAxesColumnIcon,
  FunnelIcon,
  HashIcon,
  LayoutDashboardIcon,
  LineChartIcon,
  Loader2Icon,
  LollipopIcon,
  MapIcon,
  PlusIcon,
  TableIcon,
  WaypointsIcon,
  XIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { measureLabel, PALETTE, WidgetView } from "@/components/dashboards/widget-view";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import type { DatasetOption } from "@/lib/dashboards/types";
import { useTable } from "@/lib/datasets/use-table";
import {
  AGG_LABELS,
  defaultConfig,
  fieldsOf,
  runQuery,
  SPLIT_TYPES,
  type Aggregation,
  type DateGrain,
  type FilterOp,
  type WidgetConfig,
  type WidgetType,
} from "@/lib/query/engine";
import { cn } from "@/lib/utils";

// Grouped by what people use them for; `hint` shows on hover.
const TYPES: { id: WidgetType; label: string; icon: typeof HashIcon; hint: string }[] = [
  { id: "kpi", label: "KPI", icon: HashIcon, hint: "One headline number" },
  { id: "bar", label: "Bar", icon: BarChartHorizontalIcon, hint: "Rank categories" },
  { id: "column", label: "Column", icon: BarChart3Icon, hint: "Compare a few groups or periods" },
  { id: "line", label: "Line", icon: LineChartIcon, hint: "Trend over time" },
  { id: "area", label: "Area", icon: ChartAreaIcon, hint: "Trend with volume" },
  { id: "donut", label: "Donut", icon: ChartPieIcon, hint: "Share of a whole (up to 5 + Other)" },
  { id: "treemap", label: "Treemap", icon: LayoutDashboardIcon, hint: "Share of a whole, many groups" },
  { id: "funnel", label: "Funnel", icon: FunnelIcon, hint: "Stages from largest to smallest" },
  { id: "pareto", label: "Pareto", icon: ChartBarDecreasingIcon, hint: "Which few groups make 80%" },
  { id: "lollipop", label: "Lollipop", icon: LollipopIcon, hint: "Clean ranking with many groups" },
  { id: "waterfall", label: "Waterfall", icon: WaypointsIcon, hint: "How parts add up, or change period to period" },
  { id: "histogram", label: "Histogram", icon: ChartNoAxesColumnIcon, hint: "How values are spread across ranges" },
  { id: "stacked", label: "Stacked", icon: ChartColumnStackedIcon, hint: "Totals split into parts" },
  { id: "grouped", label: "Grouped", icon: ChartBarBigIcon, hint: "Compare parts side by side" },
  { id: "heatmap", label: "Heatmap", icon: Grid3x3Icon, hint: "Two columns at once, darker = more" },
  { id: "scatter", label: "Scatter", icon: ChartScatterIcon, hint: "Do two numbers move together?" },
  { id: "bubble", label: "Bubble", icon: CircleDotIcon, hint: "Groups by two measures, size = rows" },
  { id: "box", label: "Box plot", icon: ChartCandlestickIcon, hint: "Spread of a number in each group" },
  { id: "map", label: "India map", icon: MapIcon, hint: "Values by state / UT" },
  { id: "table", label: "Table", icon: TableIcon, hint: "Exact values" },
];


const OPS: { id: FilterOp; label: string; numeric?: boolean }[] = [
  { id: "eq", label: "is" },
  { id: "neq", label: "is not" },
  { id: "contains", label: "contains" },
  { id: "gt", label: ">", numeric: true },
  { id: "gte", label: "≥", numeric: true },
  { id: "lt", label: "<", numeric: true },
  { id: "lte", label: "≤", numeric: true },
];

const GRAINS: DateGrain[] = ["day", "week", "month", "quarter", "year"];

export type WidgetDraft = { datasetId: string; config: WidgetConfig };

export function WidgetEditor({
  open,
  onOpenChange,
  datasets,
  initial,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  datasets: DatasetOption[];
  initial: WidgetDraft | null;
  onSave: (draft: WidgetDraft) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-4xl">
        {/* Remount per open so the form starts from `initial` each time. */}
        {open && <EditorForm datasets={datasets} initial={initial} onSave={onSave} onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function EditorForm({
  datasets,
  initial,
  onSave,
  onCancel,
}: {
  datasets: DatasetOption[];
  initial: WidgetDraft | null;
  onSave: (draft: WidgetDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [datasetId, setDatasetId] = useState(initial?.datasetId ?? datasets[0]?.id ?? "");
  const [config, setConfig] = useState<WidgetConfig>(
    () => initial?.config ?? starterConfig(datasets.find((d) => d.id === datasetId)),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dataset = datasets.find((d) => d.id === datasetId) ?? null;
  const fields = useMemo(() => (dataset ? fieldsOf(dataset, dataset.metrics) : []), [dataset]);
  const numericFields = fields.filter((f) => f.type === "integer" || f.type === "number");
  const binned = config.type === "histogram";
  const split = SPLIT_TYPES.includes(config.type);
  const needsGroup = config.type !== "kpi" && config.type !== "scatter";
  const categoricalFields = fields.filter((f) => !f.metric && (f.type === "text" || f.type === "boolean" || f.type === "date"));
  const seriesIsDate = fields.find((f) => f.name === config.series?.field)?.type === "date";
  // Histograms group a number column into ranges; every other chart groups by a category or date.
  const groupFields = binned
    ? numericFields
    : fields.filter((f) => !f.metric && (f.type === "text" || f.type === "boolean" || f.type === "date"));
  const groupIsDate = fields.find((f) => f.name === config.groupBy?.field)?.type === "date";
  const measureIsNumeric = numericFields.some((f) => f.name === config.measure.field);

  const set = (patch: Partial<WidgetConfig>) => setConfig((c) => ({ ...c, ...patch }));

  const ref = useMemo(
    () =>
      dataset
        ? { id: dataset.id, name: dataset.name, filePath: dataset.filePath, fileName: dataset.fileName, columns: dataset.columns }
        : null,
    [dataset],
  );
  const tableState = useTable(ref);
  const preview = useMemo(() => {
    if (tableState.status !== "ready" || !dataset) return null;
    try {
      return { result: runQuery(tableState.table, dataset.metrics, config) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Invalid settings." };
    }
  }, [tableState, dataset, config]);

  function changeDataset(id: string) {
    setDatasetId(id);
    // Fields differ between datasets, so start the query fresh but keep the look.
    setConfig((c) => ({ ...starterConfig(datasets.find((d) => d.id === id)), type: c.type, color: c.color, title: c.title }));
  }

  function changeType(type: WidgetType) {
    const numbers = numericFields.filter((f) => !f.metric);
    const pickNumber = (not?: string | null) =>
      numericFields.find((f) => f.name === config.measure.field && f.name !== not) ?? numbers.find((f) => f.name !== not) ?? numericFields[0];
    const pickGroup = (not?: string) =>
      categoricalFields.find((f) => f.name === config.groupBy?.field && f.name !== not && f.type !== "date") ??
      categoricalFields.find((f) => f.type !== "date" && f.name !== not) ??
      categoricalFields.find((f) => f.name !== not);
    const g = (f: { name: string; type: string } | undefined) =>
      f ? { field: f.name, grain: f.type === "date" ? ("month" as const) : undefined } : null;

    if (type === "scatter") {
      const x = pickNumber();
      const y = numbers.find((f) => f.name !== x?.name) ?? x;
      set({ type, groupBy: null, series: null, measure: { field: x?.name ?? null, agg: "sum" }, y: { field: y?.name ?? null, agg: "sum" } });
      return;
    }
    if (type === "bubble") {
      const x = pickNumber();
      const y = numbers.find((f) => f.name !== x?.name);
      set({
        type,
        groupBy: g(pickGroup()),
        series: null,
        measure: { field: x?.name ?? null, agg: x ? "sum" : "count" },
        y: y ? { field: y.name, agg: "avg" } : { field: null, agg: "count" },
      });
      return;
    }
    if (type === "box") {
      set({ type, groupBy: g(pickGroup()), series: null, measure: { field: pickNumber()?.name ?? null, agg: "sum" } });
      return;
    }
    if (SPLIT_TYPES.includes(type)) {
      const group = pickGroup();
      const date = categoricalFields.find((f) => f.type === "date");
      const series =
        categoricalFields.find((f) => f.name === config.series?.field && f.name !== group?.name) ??
        (type === "heatmap" && date && date.name !== group?.name ? date : undefined) ??
        categoricalFields.find((f) => f.type !== "date" && f.name !== group?.name);
      set({ type, groupBy: g(group), series: g(series) });
      return;
    }
    if (type === "histogram") {
      const field = numericFields.find((f) => f.name === config.measure.field) ?? numericFields[0];
      set({ type, groupBy: field ? { field: field.name, bins: 10 } : null, measure: { field: null, agg: "count" } });
      return;
    }
    const categorical = fields.filter((f) => !f.metric && (f.type === "text" || f.type === "boolean" || f.type === "date"));
    const current = categorical.find((f) => f.name === config.groupBy?.field);
    const field = current ?? (type === "line" || type === "area" ? categorical.find((f) => f.type === "date") : undefined) ?? categorical[0];
    if (type !== "kpi" && field) {
      set({ type, groupBy: { field: field.name, grain: field.type === "date" ? (config.groupBy?.grain ?? "month") : undefined } });
    } else {
      set({ type });
    }
  }

  async function save() {
    if (!dataset) return;
    setBusy(true);
    setError(null);
    try {
      const title = config.title.trim() || autoTitle(config);
      await onSave({ datasetId: dataset.id, config: { ...config, title } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the widget.");
      setBusy(false);
    }
  }

  if (!datasets.length) {
    return (
      <div className="py-6 text-center">
        <DialogHeader>
          <DialogTitle>Upload a dataset first</DialogTitle>
        </DialogHeader>
        <p className="mt-2 text-sm text-muted-foreground">Widgets show data from your datasets. Upload one from the Datasets page.</p>
      </div>
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{initial ? "Edit widget" : "Add widget"}</DialogTitle>
      </DialogHeader>

      <div className="grid gap-6 md:grid-cols-[1fr_1.1fr]">
        {/* Settings */}
        <div className="flex flex-col gap-4">
          <Field label="Dataset">
            <NativeSelect value={datasetId} onChange={(e) => changeDataset(e.target.value)}>
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field label="Type">
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => changeType(t.id)}
                  aria-pressed={config.type === t.id}
                  title={t.hint}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-md border py-2 text-[11px] font-medium transition-colors",
                    config.type === t.id
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <t.icon className="size-4" />
                  {t.label}
                </button>
              ))}
            </div>
          </Field>

          {config.type === "scatter" ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label="X axis">
                <NativeSelect value={config.measure.field ?? ""} onChange={(e) => set({ measure: { field: e.target.value, agg: "sum" } })}>
                  {numericFields.map((f) => (
                    <option key={f.name} value={f.name}>
                      {f.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Y axis">
                <NativeSelect value={config.y?.field ?? ""} onChange={(e) => set({ y: { field: e.target.value, agg: "sum" } })}>
                  {numericFields.map((f) => (
                    <option key={f.name} value={f.name}>
                      {f.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
          ) : config.type === "box" ? (
            <Field label="Values of">
              <NativeSelect value={config.measure.field ?? ""} onChange={(e) => set({ measure: { field: e.target.value, agg: "sum" } })}>
                {numericFields.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label={config.type === "bubble" ? "X measure" : "Measure"}>
              <NativeSelect
                value={config.measure.field ?? ""}
                onChange={(e) => {
                  const field = e.target.value || null;
                  const numeric = numericFields.some((f) => f.name === field);
                  set({ measure: { field, agg: !field ? "count" : numeric ? "sum" : "distinct" } });
                }}
              >
                <option value="">Number of rows</option>
                <optgroup label="Numbers">
                  {numericFields.map((f) => (
                    <option key={f.name} value={f.name}>
                      {f.name}
                      {f.metric ? " (custom)" : ""}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Other columns">
                  {fields
                    .filter((f) => !numericFields.includes(f))
                    .map((f) => (
                      <option key={f.name} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                </optgroup>
              </NativeSelect>
            </Field>
            <Field label="Calculate">
              <NativeSelect
                value={config.measure.agg}
                disabled={!config.measure.field}
                onChange={(e) => set({ measure: { ...config.measure, agg: e.target.value as Aggregation } })}
              >
                {(measureIsNumeric ? (Object.keys(AGG_LABELS) as Aggregation[]) : (["count", "distinct"] as Aggregation[])).map(
                  (a) => (
                    <option key={a} value={a}>
                      {AGG_LABELS[a]}
                    </option>
                  ),
                )}
              </NativeSelect>
            </Field>
          </div>
          )}

          {config.type === "bubble" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Y measure">
                <NativeSelect
                  value={config.y?.field ?? ""}
                  onChange={(e) => set({ y: e.target.value ? { field: e.target.value, agg: "avg" } : { field: null, agg: "count" } })}
                >
                  <option value="">Number of rows</option>
                  {numericFields.map((f) => (
                    <option key={f.name} value={f.name}>
                      {f.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Calculate">
                <NativeSelect
                  value={config.y?.agg ?? "count"}
                  disabled={!config.y?.field}
                  onChange={(e) => set({ y: { field: config.y?.field ?? null, agg: e.target.value as Aggregation } })}
                >
                  {(Object.keys(AGG_LABELS) as Aggregation[]).map((a) => (
                    <option key={a} value={a}>
                      {AGG_LABELS[a]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
          )}

          {needsGroup && (
            <div className="grid grid-cols-2 gap-3">
              <Field label={binned ? "Ranges of" : "Group by"}>
                <NativeSelect
                  value={config.groupBy?.field ?? ""}
                  onChange={(e) => {
                    const field = groupFields.find((f) => f.name === e.target.value);
                    set({
                      groupBy: field
                        ? binned
                          ? { field: field.name, bins: config.groupBy?.bins ?? 10 }
                          : { field: field.name, grain: field.type === "date" ? "month" : undefined }
                        : null,
                    });
                  }}
                >
                  <option value="" disabled>
                    Choose a column
                  </option>
                  {groupFields.map((f) => (
                    <option key={f.name} value={f.name}>
                      {f.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              {binned ? (
                <Field label="Ranges">
                  <NativeSelect
                    value={String(config.groupBy?.bins ?? 10)}
                    onChange={(e) => set({ groupBy: { field: config.groupBy!.field, bins: Number(e.target.value) } })}
                  >
                    {[5, 10, 15, 20, 30].map((n) => (
                      <option key={n} value={n}>
                        {n} ranges
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              ) : groupIsDate ? (
                <Field label="Period">
                  <NativeSelect
                    value={config.groupBy?.grain ?? "month"}
                    onChange={(e) => set({ groupBy: { field: config.groupBy!.field, grain: e.target.value as DateGrain } })}
                  >
                    {GRAINS.map((g) => (
                      <option key={g} value={g}>
                        {g[0].toUpperCase() + g.slice(1)}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              ) : (
                <Field label="Show">
                  <NativeSelect
                    value={`${config.sort}:${config.limit}`}
                    onChange={(e) => {
                      const [sort, limit] = e.target.value.split(":");
                      set({ sort: sort as WidgetConfig["sort"], limit: Number(limit) });
                    }}
                  >
                    <option value="value-desc:5">Top 5</option>
                    <option value="value-desc:10">Top 10</option>
                    <option value="value-desc:20">Top 20</option>
                    <option value="value-asc:10">Bottom 10</option>
                    <option value="label:0">All, A–Z</option>
                  </NativeSelect>
                </Field>
              )}
            </div>
          )}

          {(config.type === "line" || config.type === "area") && groupIsDate && (
            <Field label="Forecast">
              <NativeSelect value={String(config.forecast ?? 0)} onChange={(e) => set({ forecast: Number(e.target.value) || undefined })}>
                <option value="0">Off</option>
                {[1, 3, 6, 12].map((n) => (
                  <option key={n} value={n}>
                    Next {n} {config.groupBy?.grain ?? "month"}
                    {n > 1 ? "s" : ""} (trend-based)
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}

          {split && (
            <div className="grid grid-cols-2 gap-3">
              <Field label={config.type === "heatmap" ? "Across (columns)" : "Split by"}>
                <NativeSelect
                  value={config.series?.field ?? ""}
                  onChange={(e) => {
                    const f = categoricalFields.find((x) => x.name === e.target.value);
                    set({ series: f ? { field: f.name, grain: f.type === "date" ? "month" : undefined } : null });
                  }}
                >
                  <option value="" disabled>
                    Choose a column
                  </option>
                  {categoricalFields
                    .filter((f) => f.name !== config.groupBy?.field)
                    .map((f) => (
                      <option key={f.name} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                </NativeSelect>
              </Field>
              {seriesIsDate && (
                <Field label="Period">
                  <NativeSelect
                    value={config.series?.grain ?? "month"}
                    onChange={(e) => set({ series: { field: config.series!.field, grain: e.target.value as DateGrain } })}
                  >
                    {GRAINS.map((g) => (
                      <option key={g} value={g}>
                        {g[0].toUpperCase() + g.slice(1)}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              )}
            </div>
          )}

          <Field label="Filters">
            <div className="flex flex-col gap-2">
              {config.filters.map((f, i) => {
                const isNum = numericFields.some((n) => n.name === f.field);
                const update = (patch: Partial<typeof f>) =>
                  set({ filters: config.filters.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="grid grid-cols-[1fr_88px_1fr_auto] gap-1.5">
                    <NativeSelect value={f.field} onChange={(e) => update({ field: e.target.value })}>
                      {fields.map((x) => (
                        <option key={x.name} value={x.name}>
                          {x.name}
                        </option>
                      ))}
                    </NativeSelect>
                    <NativeSelect value={f.op} onChange={(e) => update({ op: e.target.value as FilterOp })}>
                      {OPS.filter((o) => isNum || !o.numeric).map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </NativeSelect>
                    <Input
                      className="h-9"
                      value={f.value}
                      placeholder="Value"
                      inputMode={isNum ? "decimal" : undefined}
                      onChange={(e) => update({ value: e.target.value })}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remove filter"
                      onClick={() => set({ filters: config.filters.filter((_, j) => j !== i) })}
                    >
                      <XIcon />
                    </Button>
                  </div>
                );
              })}
              <Button
                variant="outline"
                size="sm"
                className="w-fit"
                disabled={!fields.length}
                onClick={() => set({ filters: [...config.filters, { field: fields[0].name, op: "eq", value: "" }] })}
              >
                <PlusIcon />
                Add filter
              </Button>
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Color">
              <div className="flex gap-2">
                {PALETTE.map((c, i) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${i + 1}`}
                    aria-pressed={config.color === i + 1}
                    onClick={() => set({ color: i + 1 })}
                    className={cn(
                      "size-7 rounded-md ring-offset-2 ring-offset-background transition-shadow",
                      config.color === i + 1 && "ring-2 ring-foreground",
                    )}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </Field>
            <Field label="Number format">
              <NativeSelect value={config.format} onChange={(e) => set({ format: e.target.value as WidgetConfig["format"] })}>
                <option value="number">1,234</option>
                <option value="currency">₹1,234</option>
                <option value="percent">12.5%</option>
              </NativeSelect>
            </Field>
          </div>

          <Field label="Title">
            <Input value={config.title} placeholder={autoTitle(config)} maxLength={80} onChange={(e) => set({ title: e.target.value })} />
          </Field>
        </div>

        {/* Live preview */}
        <div className="flex flex-col gap-2">
          <Label>Preview</Label>
          <div className="flex h-80 flex-col rounded-md border border-border bg-card p-4 shadow-card md:sticky md:top-0">
            <p className="mb-2 truncate text-sm font-semibold text-foreground">{config.title.trim() || autoTitle(config)}</p>
            <div className="min-h-0 flex-1">
              {tableState.status === "loading" || tableState.status === "idle" ? (
                <p className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2Icon className="size-4 animate-spin" />
                  Loading data…
                </p>
              ) : tableState.status === "error" ? (
                <p className="flex h-full items-center justify-center text-sm text-destructive">{tableState.message}</p>
              ) : preview && "error" in preview ? (
                <p className="flex h-full items-center justify-center text-sm text-destructive">{preview.error}</p>
              ) : preview ? (
                (needsGroup && !config.groupBy) || (split && !config.series) ? (
                  <p className="flex h-full items-center justify-center text-sm text-muted-foreground">Choose a column to group by.</p>
                ) : (
                  <WidgetView config={config} result={preview.result} />
                )
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button onClick={save} disabled={busy || !dataset || (needsGroup && !config.groupBy) || (split && !config.series)}>
          {busy && <Loader2Icon className="animate-spin" />}
          {initial ? "Save changes" : "Add to dashboard"}
        </Button>
      </DialogFooter>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

// A sensible first chart for a dataset: total of its main number column, by its first category.
function starterConfig(dataset: DatasetOption | undefined): WidgetConfig {
  if (!dataset) return defaultConfig();
  const fields = fieldsOf(dataset, dataset.metrics);
  const numbers = fields.filter((f) => !f.metric && (f.type === "number" || f.type === "integer") && !/id$/i.test(f.name));
  const measure = numbers.find((f) => /revenue|sales|amount|total|profit/i.test(f.name)) ?? numbers[0];
  const group = fields.find((f) => f.type === "text" || f.type === "boolean") ?? fields.find((f) => f.type === "date");
  return defaultConfig({
    measure: measure ? { field: measure.name, agg: "sum" } : { field: null, agg: "count" },
    groupBy: group ? { field: group.name, grain: group.type === "date" ? "month" : undefined } : null,
  });
}

export function autoTitle(config: WidgetConfig) {
  if (config.type === "histogram" && config.groupBy) return `Distribution of ${config.groupBy.field}`;
  if (config.type === "scatter") return `${config.y?.field ?? "Y"} vs ${config.measure.field ?? "X"}`;
  if (config.type === "box" && config.groupBy) return `Spread of ${config.measure.field} by ${config.groupBy.field}`;
  if (SPLIT_TYPES.includes(config.type) && config.groupBy && config.series)
    return `${measureLabel(config)} by ${config.groupBy.field} and ${config.series.field}`;
  const what = measureLabel(config);
  return config.type === "kpi" || !config.groupBy ? what : `${what} by ${config.groupBy.field}`;
}
