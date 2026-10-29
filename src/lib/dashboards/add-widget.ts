"use client";

import { placeNew } from "@/lib/dashboards/layout";
import type { LayoutItem } from "@/lib/dashboards/queries";
import type { WidgetConfig } from "@/lib/query/engine";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

// Adds a widget to an existing dashboard and places it at the bottom of its layout.
export async function addWidgetToDashboard({
  dashboardId,
  orgId,
  datasetId,
  config,
}: {
  dashboardId: string;
  orgId: string;
  datasetId: string;
  config: WidgetConfig;
}) {
  const supabase = createClient();
  const { data: widget, error } = await supabase
    .from("widgets")
    .insert({ dashboard_id: dashboardId, org_id: orgId, dataset_id: datasetId, config: config as unknown as NonNullable<Json> })
    .select("id")
    .single();
  if (error || !widget) throw new Error(error?.message ?? "Couldn't add the widget.");

  const { data: dashboard } = await supabase.from("dashboards").select("layout").eq("id", dashboardId).single();
  const layout = (dashboard?.layout as unknown as LayoutItem[]) ?? [];
  const next = [...layout, placeNew({ id: widget.id, config }, layout)];
  await supabase.from("dashboards").update({ layout: next as unknown as NonNullable<Json> }).eq("id", dashboardId);
}
