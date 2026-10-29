"use client";

import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";

import {
  CheckIcon,
  GripVerticalIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  PencilIcon,
  PlusIcon,
  Settings2Icon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactGridLayout, { useContainerWidth, type Layout } from "react-grid-layout";

import { WidgetEditor, type WidgetDraft } from "@/components/dashboards/widget-editor";
import { WidgetView } from "@/components/dashboards/widget-view";
import { IconTile } from "@/components/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Dashboard, DatasetOption, LayoutItem, Widget } from "@/lib/dashboards/queries";
import { useTable } from "@/lib/datasets/use-table";
import { runQuery, type WidgetConfig } from "@/lib/query/engine";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

const COLS = 12;
const ROW_HEIGHT = 40;
const MOBILE_BREAKPOINT = 640;

export function DashboardBuilder({ dashboard, datasets }: { dashboard: Dashboard; datasets: DatasetOption[] }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [name, setName] = useState(dashboard.name);
  const [widgets, setWidgets] = useState<Widget[]>(dashboard.widgets);
  const [layout, setLayout] = useState<LayoutItem[]>(() => withAllWidgets(dashboard.layout, dashboard.widgets));
  const [editing, setEditing] = useState(dashboard.widgets.length === 0);
  const [editor, setEditor] = useState<{ open: boolean; widget: Widget | null }>({ open: false, widget: null });
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { width, containerRef, mounted } = useContainerWidth();
  const mobile = mounted && width < MOBILE_BREAKPOINT;

  async function persistLayout(next: LayoutItem[]) {
    setSaving(true);
    await supabase.from("dashboards").update({ layout: next as unknown as NonNullable<Json> }).eq("id", dashboard.id);
    setSaving(false);
  }

  function onLayoutChange(next: Layout) {
    const clean = next.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }));
    if (sameLayout(clean, layout)) return;
    setLayout(clean);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persistLayout(clean), 600);
  }

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  async function saveWidget(draft: WidgetDraft) {
    const existing = editor.widget;
    if (existing) {
      const { error } = await supabase
        .from("widgets")
        .update({ dataset_id: draft.datasetId, config: draft.config as unknown as NonNullable<Json> })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
      setWidgets((ws) => ws.map((w) => (w.id === existing.id ? { ...w, datasetId: draft.datasetId, config: draft.config } : w)));
    } else {
      const { data, error } = await supabase
        .from("widgets")
        .insert({
          dashboard_id: dashboard.id,
          org_id: dashboard.orgId,
          dataset_id: draft.datasetId,
          config: draft.config as unknown as NonNullable<Json>,
        })
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message ?? "Couldn't add the widget.");
      const widget: Widget = { id: data.id, datasetId: draft.datasetId, config: draft.config };
      const next = [...layout, placeNew(widget, layout)];
      setWidgets((ws) => [...ws, widget]);
      setLayout(next);
      await persistLayout(next);
    }
    setEditor({ open: false, widget: null });
  }

  async function deleteWidget(id: string) {
    await supabase.from("widgets").delete().eq("id", id);
    const next = layout.filter((l) => l.i !== id);
    setWidgets((ws) => ws.filter((w) => w.id !== id));
    setLayout(next);
    await persistLayout(next);
  }

  async function saveName() {
    const trimmed = name.trim();
    if (!trimmed || trimmed === dashboard.name) return setName(trimmed || dashboard.name);
    await supabase.from("dashboards").update({ name: trimmed }).eq("id", dashboard.id);
    router.refresh();
  }

  const datasetById = useMemo(() => new Map(datasets.map((d) => [d.id, d])), [datasets]);

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <IconTile icon={LayoutDashboardIcon} tone="secondary" className="hidden sm:flex" />
          {editing ? (
            <Input
              value={name}
              aria-label="Dashboard name"
              maxLength={120}
              className="h-9 w-64 text-base font-semibold"
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
          ) : (
            <h1 className="truncate text-xl font-bold tracking-tight text-foreground">{name}</h1>
          )}
          {saving && <Loader2Icon className="size-4 animate-spin text-muted-foreground" aria-label="Saving" />}
        </div>
        <div className="flex items-center gap-2">
          {editing && (
            <>
              <DeleteDashboardButton id={dashboard.id} name={name} />
              <Button variant="outline" onClick={() => setEditor({ open: true, widget: null })}>
                <PlusIcon />
                Add widget
              </Button>
            </>
          )}
          <Button variant={editing ? "default" : "outline"} onClick={() => setEditing((e) => !e)}>
            {editing ? <CheckIcon /> : <PencilIcon />}
            {editing ? "Done" : "Edit dashboard"}
          </Button>
        </div>
      </div>

      {editing && widgets.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Drag widgets by the <GripVerticalIcon className="inline size-3" /> handle and resize from the bottom-right corner.
          Changes save automatically.
        </p>
      )}

      {/* Grid */}
      <div ref={containerRef} className={cn("dashboard-grid", editing && "is-editing")}>
        {widgets.length === 0 ? (
          <section className="flex flex-col items-center rounded-md border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
            <IconTile icon={LayoutDashboardIcon} tone="secondary" className="size-14 [&_svg]:size-7" />
            <h2 className="mt-5 text-base font-semibold text-foreground">This dashboard is empty</h2>
            <p className="mt-1.5 mb-5 max-w-sm text-sm text-muted-foreground">
              Add KPIs, charts and tables from your datasets, then arrange them the way you like.
            </p>
            <Button onClick={() => setEditor({ open: true, widget: null })}>
              <PlusIcon />
              Add your first widget
            </Button>
          </section>
        ) : mobile ? (
          <div className="flex flex-col gap-4">
            {[...layout]
              .sort((a, b) => a.y - b.y || a.x - b.x)
              .map((item) => {
                const widget = widgets.find((w) => w.id === item.i);
                return widget ? (
                  <div key={widget.id} style={{ height: item.h * ROW_HEIGHT + (item.h - 1) * 16 }}>
                    <WidgetCard
                      widget={widget}
                      dataset={widget.datasetId ? (datasetById.get(widget.datasetId) ?? null) : null}
                      editing={editing}
                      onEdit={() => setEditor({ open: true, widget })}
                      onDelete={() => deleteWidget(widget.id)}
                    />
                  </div>
                ) : null;
              })}
          </div>
        ) : (
          mounted && (
            <ReactGridLayout
              width={width}
              layout={layout}
              gridConfig={{ cols: COLS, rowHeight: ROW_HEIGHT, margin: [16, 16], containerPadding: [0, 0] }}
              dragConfig={{ enabled: editing, handle: ".widget-drag" }}
              resizeConfig={{ enabled: editing, handles: ["se"] }}
              onLayoutChange={onLayoutChange}
            >
              {widgets.map((widget) => (
                <div key={widget.id}>
                  <WidgetCard
                    widget={widget}
                    dataset={widget.datasetId ? (datasetById.get(widget.datasetId) ?? null) : null}
                    editing={editing}
                    onEdit={() => setEditor({ open: true, widget })}
                    onDelete={() => deleteWidget(widget.id)}
                  />
                </div>
              ))}
            </ReactGridLayout>
          )
        )}
      </div>

      <WidgetEditor
        open={editor.open}
        onOpenChange={(open) => setEditor((e) => ({ ...e, open }))}
        datasets={datasets}
        initial={
          editor.widget
            ? { datasetId: editor.widget.datasetId ?? datasets[0]?.id ?? "", config: editor.widget.config }
            : null
        }
        onSave={saveWidget}
      />
    </div>
  );
}

function WidgetCard({
  widget,
  dataset,
  editing,
  onEdit,
  onDelete,
}: {
  widget: Widget;
  dataset: DatasetOption | null;
  editing: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-md border bg-card shadow-card",
        editing ? "border-dashed border-primary/40" : "border-border",
      )}
    >
      <div className="flex items-center gap-1 border-b border-border py-2 pr-2 pl-3">
        {editing && (
          <button
            type="button"
            className="widget-drag -ml-1 cursor-grab rounded p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing"
            aria-label="Drag to move"
          >
            <GripVerticalIcon className="size-4" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{widget.config.title}</p>
          {dataset && <p className="truncate text-[11px] text-muted-foreground">{dataset.name}</p>}
        </div>
        {editing && (
          <>
            <Button variant="ghost" size="icon" className="size-7" aria-label="Edit widget" onClick={onEdit}>
              <Settings2Icon className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" className="size-7" aria-label="Delete widget" onClick={onDelete}>
              <Trash2Icon className="size-4" />
            </Button>
          </>
        )}
      </div>
      <div className="min-h-0 flex-1 p-3">
        {dataset ? (
          <WidgetBody config={widget.config} dataset={dataset} />
        ) : (
          <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
            This widget&apos;s dataset was deleted.
          </p>
        )}
      </div>
    </div>
  );
}

function WidgetBody({ config, dataset }: { config: WidgetConfig; dataset: DatasetOption }) {
  const ref = useMemo(
    () => ({ id: dataset.id, name: dataset.name, filePath: dataset.filePath, fileName: dataset.fileName }),
    [dataset],
  );
  const state = useTable(ref);
  const result = useMemo(() => {
    if (state.status !== "ready") return null;
    try {
      return runQuery(state.table, dataset.metrics, config);
    } catch {
      return null;
    }
  }, [state, dataset.metrics, config]);

  if (state.status === "error") {
    return <p className="flex h-full items-center justify-center text-sm text-destructive">{state.message}</p>;
  }
  if (!result) {
    return <div className="h-full animate-pulse rounded bg-muted" />;
  }
  return <WidgetView config={config} result={result} />;
}

function DeleteDashboardButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    const { data, error: deleteError } = await createClient().from("dashboards").delete().eq("id", id).select("id");
    if (deleteError || !data?.length) {
      setBusy(false);
      setError(deleteError?.message ?? "Only the creator or a workspace admin can delete this dashboard.");
      return;
    }
    router.replace("/app/dashboards");
    router.refresh();
  }

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" size="icon" aria-label="Delete dashboard" />}>
        <Trash2Icon />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete this dashboard?</DialogTitle>
          <DialogDescription>
            &ldquo;{name}&rdquo; and its widgets will be deleted. Your datasets are not affected.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={busy} />}>Cancel</DialogClose>
          <Button variant="destructive" onClick={remove} disabled={busy}>
            {busy && <Loader2Icon className="animate-spin" />}
            Delete dashboard
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- layout helpers ----------

function placeNew(widget: Widget, layout: LayoutItem[]): LayoutItem {
  const kpi = widget.config.type === "kpi";
  const w = kpi ? 3 : 6;
  const bottom = layout.reduce((max, l) => Math.max(max, l.y + l.h), 0);
  // Fill the last row if there's room, otherwise start a new one.
  const lastRow = layout.filter((l) => l.y + l.h === bottom);
  const usedX = lastRow.reduce((max, l) => Math.max(max, l.x + l.w), 0);
  const fits = lastRow.length > 0 && usedX + w <= COLS && lastRow.every((l) => l.h === (kpi ? 3 : 7));
  return { i: widget.id, x: fits ? usedX : 0, y: fits ? lastRow[0].y : bottom, w, h: kpi ? 3 : 7 };
}

// Widgets missing from the saved layout (e.g. added elsewhere) get a spot at the bottom.
function withAllWidgets(layout: LayoutItem[], widgets: Widget[]) {
  const ids = new Set(widgets.map((w) => w.id));
  const next = layout.filter((l) => ids.has(l.i));
  for (const w of widgets) if (!next.some((l) => l.i === w.id)) next.push(placeNew(w, next));
  return next;
}

function sameLayout(a: LayoutItem[], b: LayoutItem[]) {
  if (a.length !== b.length) return false;
  const byId = new Map(b.map((l) => [l.i, l]));
  return a.every((l) => {
    const o = byId.get(l.i);
    return o && o.x === l.x && o.y === l.y && o.w === l.w && o.h === l.h;
  });
}
