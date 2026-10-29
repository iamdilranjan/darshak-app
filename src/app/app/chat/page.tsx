import { Suspense } from "react";

import { ChatApp } from "@/components/chat/chat-app";
import { groqConfigured } from "@/lib/ai/groq";
import { suggestQuestions } from "@/lib/ai/prompt";
import { getCurrentWorkspace } from "@/lib/auth";
import { listDashboards } from "@/lib/dashboards/queries";
import type { Analysis } from "@/lib/datasets/analyze";
import type { ColumnInfo } from "@/lib/datasets/parse";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "AI Chat — Darshak" };

export default function ChatPage({ searchParams }: PageProps<"/app/chat">) {
  return (
    <Suspense fallback={<div className="m-6 h-96 animate-pulse rounded-md bg-muted" />}>
      <ChatContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ChatContent({ searchParams }: Pick<PageProps<"/app/chat">, "searchParams">) {
  const params = await searchParams;
  const chatParam = typeof params.chat === "string" ? params.chat : null;
  const datasetParam = typeof params.dataset === "string" ? params.dataset : null;

  const workspace = await getCurrentWorkspace();
  const supabase = await createClient();
  const [{ data: datasets }, { data: chats }, dashboards] = await Promise.all([
    supabase
      .from("datasets")
      .select("id, name, row_count, columns, analysis")
      .eq("org_id", workspace.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("chats")
      .select("id, title, dataset_id, updated_at")
      .eq("org_id", workspace.id)
      .order("updated_at", { ascending: false })
      .limit(40),
    listDashboards(workspace.id),
  ]);

  const chatId = chats?.some((c) => c.id === chatParam) ? chatParam : null;

  return (
    <ChatApp
      key={chatId ?? `new-${datasetParam ?? ""}`}
      orgId={workspace.id}
      aiReady={groqConfigured()}
      initialChatId={chatId}
      initialDatasetId={datasetParam}
      datasets={(datasets ?? []).map((d) => ({
        id: d.id,
        name: d.name,
        rowCount: d.row_count,
        suggestions: suggestQuestions(d.analysis as unknown as Analysis | null, d.columns as unknown as ColumnInfo[]),
      }))}
      chats={(chats ?? []).map((c) => ({ id: c.id, title: c.title, datasetId: c.dataset_id, updatedAt: c.updated_at }))}
      dashboards={dashboards.map((d) => ({ id: d.id, name: d.name }))}
    />
  );
}
