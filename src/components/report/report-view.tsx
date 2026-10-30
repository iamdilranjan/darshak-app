"use client";

import {
  ChevronLeftIcon,
  WorkflowIcon, CheckIcon, FileSpreadsheetIcon, Loader2Icon, PencilIcon, PlusIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { ChatPanel } from "@/components/chat/chat-panel";
import { LiveSync } from "@/components/connectors/live-sync";
import { describeQuery } from "@/components/chat/visual-card";
import { WidgetEditor, type WidgetDraft } from "@/components/dashboards/widget-editor";
import { AnalyzeButton } from "@/components/datasets/analyze-button";
import { DeleteDatasetButton } from "@/components/datasets/delete-dataset-button";
import { AddDataDialog } from "@/components/report/add-data-dialog";
import { EMPTY_FILTERS, FilterBar, toEngineFilters, type ReportFilters } from "@/components/report/filter-bar";
import { sourceInfo } from "@/components/connectors/source-info";
import { ExportMenu } from "@/components/report/export-menu";
import { CommentsDialog, useComments, type Teammate } from "@/components/report/comments";
import { SavedViews } from "@/components/report/saved-views";
import { ReportGrid } from "@/components/report/report-grid";
import { ShareDialog } from "@/components/report/share-dialog";
import { SummaryCard } from "@/components/report/summary-card";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import type { Dashboard, LayoutItem, Widget } from "@/lib/dashboards/types";
import { placeNew, sameLayout, withAllWidgets } from "@/lib/dashboards/layout";
import { formatBytes } from "@/lib/datasets/parse";
import type { WidgetConfig } from "@/lib/query/engine";
import { ensureReport } from "@/lib/reports/ensure";
import type { Report } from "@/lib/reports/queries";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

const OP_TEXT: Record<string, string> = { eq: "=", neq: "≠", gt: ">", gte: "from", lt: "<", lte: "to", contains: "contains" };
export function ReportView({
  report,
  reports,
  aiReady,
  permissions,
  team,
  suggestions,
  dataSection,
}: {
  report: Report;
  reports: { id: string; name: string }[];
  aiReady: boolean;
  // canManage: owner/admin. canEdit: everyone but viewers. canDelete: owner/admin or whoever added it.
  permissions: { canManage: boolean; canEdit: boolean; canDelete: boolean; userId: string };
  team: Teammate[];
  suggestions: string[];
  dataSection: React.ReactNode;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { dataset } = report;
  const [dashboard, setDashboard] = useState<Dashboard | null>(report.dashboard);
  const [widgets, setWidgets] = useState<Widget[]>(report.dashboard?.widgets ?? []);
  const [layout, setLayout] = useState<LayoutItem[]>(() =>
    report.dashboard ? withAllWidgets(report.dashboard.layout, report.dashboard.widgets) : [],
  );
  const [setupError, setSetupError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editor, setEditor] = useState<{ open: boolean; widget: Widget | null }>({ open: false, widget: null });
  const [filters, setFilters] = useState<ReportFilters>(EMPTY_FILTERS);
  const [chatOpen, setChatOpen] = useState(false);
  const comments = useComments(dataset.id, dataset.orgId);
  const [commentsFor, setCommentsFor] = useState<Widget | null>(null);
  const [ask, setAsk] = useState<{ id: number; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const dateField = dataset.analysis?.dateColumn ?? null;
  const engineFilters = useMemo(() => toEngineFilters(filters, dateField), [filters, dateField]);
  // How KPI cards compute their % change, chosen in the filter bar.
  const compare = useMemo(
    () => ({ mode: filters.compare ?? ("prev-month" as const), range: filters.from || filters.to ? { from: filters.from, to: filters.to } : undefined }),
    [filters.compare, filters.from, filters.to],
  );
  const filterText = engineFilters.length
    ? `Filters: ${engineFilters.map((f) => `${f.field} ${OP_TEXT[f.op]} ${f.value}`).join(", ")}`
    : "";
  const tableRef = useMemo(
    () => ({ id: dataset.id, name: dataset.name, filePath: dataset.filePath, fileName: dataset.fileName, columns: dataset.columns }),
    [dataset],
  );

  // First visit: build the report's starter KPIs and charts.
  useEffect(() => {
    if (report.dashboard || !permissions.canEdit) return;
    let cancelled = false;
    ensureReport({ datasetId: dataset.id, orgId: dataset.orgId, name: dataset.name, analysis: dataset.analysis, columns: dataset.columns })
      .then((d) => {
        if (cancelled) return;
        setDashboard(d);
        setWidgets(d.widgets);
        setLayout(withAllWidgets(d.layout, d.widgets));
      })
      .catch((e: unknown) => !cancelled && setSetupError(e instanceof Error ? e.message : "Couldn't build the report."));
    return () => {
      cancelled = true;
    };
  }, [report.dashboard, dataset, permissions.canEdit]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  useEffect(() => {
    if (!chatOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setChatOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chatOpen]);

  async function persistLayout(next: LayoutItem[]) {
    if (!dashboard) return;
    setSaving(true);
    await supabase.from("dashboards").update({ layout: next as unknown as NonNullable<Json> }).eq("id", dashboard.id);
    setSaving(false);
  }

  function onLayoutChange(next: LayoutItem[]) {
    if (sameLayout(next, layout)) return;
    setLayout(next);
    if (!editing) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persistLayout(next), 600);
  }

  async function addWidget(config: WidgetConfig) {
    if (!dashboard) throw new Error("The report is still being set up.");
    const { data, error } = await supabase
      .from("widgets")
      .insert({ dashboard_id: dashboard.id, org_id: dataset.orgId, dataset_id: dataset.id, config: config as unknown as NonNullable<Json> })
      .select("id")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Couldn't add the chart.");
    const widget: Widget = { id: data.id, datasetId: dataset.id, config };
    const next = [...layout, placeNew(widget, layout)];
    setWidgets((ws) => [...ws, widget]);
    setLayout(next);
    await persistLayout(next);
  }

  async function saveWidget(draft: WidgetDraft) {
    const existing = editor.widget;
    if (existing) {
      const { error } = await supabase
        .from("widgets")
        .update({ config: draft.config as unknown as NonNullable<Json> })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
      setWidgets((ws) => ws.map((w) => (w.id === existing.id ? { ...w, config: draft.config } : w)));
    } else {
      await addWidget(draft.config);
    }
    setEditor({ open: false, widget: null });
  }

  function explain(widget: Widget) {
    setAsk({
      id: Date.now(),
      text: `Explain the chart "${widget.config.title}" (${describeQuery(widget.config)}). What stands out, and what might be driving it?`,
    });
    setChatOpen(true);
  }

  async function deleteWidget(id: string) {
    await supabase.from("widgets").delete().eq("id", id);
    const next = layout.filter((l) => l.i !== id);
    setWidgets((ws) => ws.filter((w) => w.id !== id));
    setLayout(next);
    await persistLayout(next);
  }

  // On phones/tablets the chat opens in a sheet and gets its own close button.
  const renderChat = (onClose?: () => void) => (
    <ChatPanel
      datasetId={dataset.id}
      datasetName={dataset.name}
      chats={report.chats}
      suggestions={suggestions}
      filters={engineFilters}
      aiReady={aiReady}
      canSetUpAi={permissions.canManage}
      onPin={permissions.canEdit ? addWidget : undefined}
      onClose={onClose}
      ask={ask}
    />
  );

  return (
    <div className="flex h-[calc(100svh-3.5rem)] min-h-0 print:block print:h-auto">
      <div className="min-w-0 flex-1 overflow-y-auto print:overflow-visible">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 p-4 sm:p-6 lg:px-8">
          <Link href="/app/reports" className="-mb-2 flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary print:hidden">
            <ChevronLeftIcon className="size-3.5" />
            All reports
          </Link>
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-[#EBF2F1] text-[#0E9384]">
                <FileSpreadsheetIcon className="size-5" />
              </span>
              <div className="min-w-0">
                <h1 className="hidden text-lg font-bold text-foreground print:block">{dataset.name}</h1>
                {reports.length > 1 ? (
                  <NativeSelect
                    aria-label="Switch report"
                    className="w-64 max-w-full print:hidden [&_select]:h-8 [&_select]:border-transparent [&_select]:bg-transparent [&_select]:pl-0 [&_select]:text-lg [&_select]:font-bold [&_select]:shadow-none"
                    value={dataset.id}
                    onChange={(e) => router.push(`/app/reports/${e.target.value}`)}
                  >
                    {reports.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </NativeSelect>
                ) : (
                  <h1 className="truncate text-lg font-bold tracking-tight text-foreground print:hidden">{dataset.name}</h1>
                )}
                <p className="text-xs text-muted-foreground">
                  {dataset.rowCount.toLocaleString("en-IN")} rows · {dataset.columnCount} columns ·{" "}
                  {dataset.source.kind === "upload" ? formatBytes(dataset.fileSize) : sourceInfo(dataset.source.kind, "app" in dataset.source ? dataset.source.app : undefined).label}
                  {saving && <Loader2Icon className="ml-2 inline size-3 animate-spin" aria-label="Saving" />}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button onClick={() => setChatOpen(true)} aria-expanded={chatOpen} aria-controls="ask-darshak">
                <SparklesIcon />
                Ask AI
              </Button>
              {permissions.canEdit && (
              <ShareDialog
                dataset={tableRef}
                orgId={dataset.orgId}
                analysis={dataset.analysis}
                metrics={dataset.metrics}
                widgets={widgets}
                layout={layout}
                filters={engineFilters}
                filterText={filterText}
              />
              )}
              {permissions.canEdit && (
                <Button variant="outline" render={<Link href={`/app/automations?new=${dataset.id}`} />} title="Email this report on a schedule, or get alerts">
                  <WorkflowIcon />
                  Automate
                </Button>
              )}
              <ExportMenu dataset={tableRef} name={dataset.name} metrics={dataset.metrics} filters={engineFilters} disabled={editing} />
              {dataset.source.kind !== "upload" && permissions.canEdit && (
                <LiveSync datasetId={dataset.id} kind={dataset.source.kind} syncedAt={dataset.syncedAt} />
              )}
              {permissions.canEdit && <AddDataDialog dataset={tableRef} orgId={dataset.orgId} rowCount={dataset.rowCount} />}
              {editing && (
                <Button variant="outline" onClick={() => setEditor({ open: true, widget: null })} disabled={!dashboard}>
                  <PlusIcon />
                  Add chart
                </Button>
              )}
              {permissions.canEdit && (
                <Button variant={editing ? "default" : "outline"} onClick={() => setEditing((e) => !e)} disabled={!dashboard}>
                  {editing ? <CheckIcon /> : <PencilIcon />}
                  {editing ? "Done" : "Customize"}
                </Button>
              )}
              {permissions.canDelete && <DeleteDatasetButton id={dataset.id} name={dataset.name} filePath={dataset.filePath} />}
            </div>
          </div>

          <div className="print:hidden">
            <FilterBar dataset={tableRef} columns={dataset.columns} dateField={dateField} value={filters} onChange={setFilters}>
              <SavedViews
                datasetId={dataset.id}
                orgId={dataset.orgId}
                userId={permissions.userId}
                canManage={permissions.canManage}
                value={filters}
                onApply={setFilters}
              />
            </FilterBar>
          </div>
          <p className="hidden text-xs text-muted-foreground print:block">
            Generated by Darshak · {filterText || "All data, no filters"}
          </p>

          {dataset.analysis ? (
            <SummaryCard analysis={dataset.analysis} filtered={engineFilters.length > 0} />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card px-5 py-4 shadow-card">
              <p className="text-sm text-muted-foreground">This file hasn&apos;t been analyzed yet. Run it to get a summary and insights.</p>
              {permissions.canEdit && <AnalyzeButton id={dataset.id} filePath={dataset.filePath} fileName={dataset.fileName} columns={dataset.columns} />}
            </div>
          )}

          {editing && (
            <p className="text-xs text-muted-foreground">
              Drag cards by their handle, resize from the corner, or use ⚙ to change a chart. Changes save automatically.
            </p>
          )}

          {!dashboard && !permissions.canEdit ? (
            <p className="rounded-md border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
              This report has no charts yet. Someone who can edit it needs to open it once.
            </p>
          ) : setupError ? (
            <p className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{setupError}</p>
          ) : !dashboard ? (
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-28 animate-pulse rounded-md bg-muted" />
                ))}
              </div>
              <div className="h-72 animate-pulse rounded-md bg-muted" />
            </div>
          ) : widgets.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
              No charts yet. Click <strong>Customize → Add chart</strong>, or pin answers from the AI chat.
            </div>
          ) : (
            <ReportGrid
              widgets={widgets}
              layout={layout}
              dataset={dataset}
              filters={engineFilters}
              compare={compare}
              commentCount={comments.countFor}
              onComments={setCommentsFor}
              editing={editing}
              onLayoutChange={onLayoutChange}
              onEdit={(widget) => setEditor({ open: true, widget })}
              onDelete={deleteWidget}
              onExplain={aiReady ? explain : undefined}
            />
          )}

          <div className="print:hidden">{dataSection}</div>
        </div>
      </div>

      {commentsFor && (
        <CommentsDialog
          open
          onOpenChange={(o) => !o && setCommentsFor(null)}
          title={commentsFor.config.title}
          comments={comments.comments.filter((c) => c.widgetId === commentsFor.id)}
          team={team}
          userId={permissions.userId}
          canManage={permissions.canManage}
          onAdd={(body) => comments.add(commentsFor.id, body)}
          onRemove={comments.remove}
        />
      )}
      {!chatOpen && (
        <Button
          className="fixed right-5 bottom-5 z-40 h-11 rounded-full px-5 shadow-card-lg print:hidden"
          onClick={() => setChatOpen(true)}
          aria-controls="ask-darshak"
        >
          <SparklesIcon />
          Ask AI
        </Button>
      )}
      <div
        aria-hidden="true"
        onClick={() => setChatOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-black/20 transition-opacity duration-200 print:hidden",
          chatOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        id="ask-darshak"
        role="dialog"
        aria-label="Ask Darshak"
        aria-modal="false"
        inert={!chatOpen}
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-card shadow-card-lg transition-transform duration-300 ease-out sm:w-[440px] print:hidden",
          chatOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        {renderChat(() => setChatOpen(false))}
      </aside>

      <WidgetEditor
        open={editor.open}
        onOpenChange={(open) => setEditor((e) => ({ ...e, open }))}
        datasets={[dataset]}
        initial={editor.widget ? { datasetId: dataset.id, config: editor.widget.config } : null}
        onSave={saveWidget}
      />
    </div>
  );
}
