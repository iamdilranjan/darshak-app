"use client";

import type { Dashboard } from "@/lib/dashboards/types";
import type { Analysis } from "@/lib/datasets/analyze";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { buildReportWidgets } from "@/lib/reports/build";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

// Creates a dataset's report (dashboard + starter KPIs and charts) the first time
// it's opened. Safe to call twice: dataset_id is unique, so a second caller just
// reads the report the first one made.
export async function ensureReport({
  datasetId,
  orgId,
  name,
  analysis,
  columns,
}: {
  datasetId: string;
  orgId: string;
  name: string;
  analysis: Analysis | null;
  columns: ColumnInfo[];
}): Promise<Dashboard> {
  const supabase = createClient();
  // ignoreDuplicates: a second caller gets no row back (not a 409) and reads the existing one.
  const { data: created, error } = await supabase
    .from("dashboards")
    .upsert({ org_id: orgId, dataset_id: datasetId, name }, { onConflict: "dataset_id", ignoreDuplicates: true })
    .select("id")
    .maybeSingle();

  if (error || !created) {
    const { data: existing } = await supabase
      .from("dashboards")
      .select("id, org_id, name, layout, widgets(id, dataset_id, config)")
      .eq("dataset_id", datasetId)
      .single();
    if (!existing) throw new Error(error?.message ?? "Couldn't create the report.");
    return {
      id: existing.id,
      orgId: existing.org_id,
      name: existing.name,
      layout: existing.layout as unknown as Dashboard["layout"],
      widgets: existing.widgets.map((w) => ({ id: w.id, datasetId: w.dataset_id, config: w.config as unknown as Dashboard["widgets"][number]["config"] })),
    };
  }

  const starters = buildReportWidgets(analysis, columns);
  const { data: rows, error: widgetError } = starters.length
    ? await supabase
        .from("widgets")
        .insert(
          starters.map((s) => ({
            dashboard_id: created.id,
            org_id: orgId,
            dataset_id: datasetId,
            config: s.config as unknown as NonNullable<Json>,
          })),
        )
        .select("id")
    : { data: [], error: null };
  if (widgetError) throw new Error(widgetError.message);

  // Insert returns rows in the order given, so ids line up with the starters.
  const widgets = (rows ?? []).map((r, i) => ({ id: r.id, datasetId, config: starters[i].config }));
  const layout = widgets.map((w, i) => ({ i: w.id, ...starters[i].place }));
  await supabase.from("dashboards").update({ layout: layout as unknown as NonNullable<Json> }).eq("id", created.id);

  return { id: created.id, orgId, name, layout, widgets };
}
