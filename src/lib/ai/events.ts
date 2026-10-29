import type { QueryResult, WidgetConfig } from "@/lib/query/engine";

// pinnable: false for one-off analyses (e.g. "why did it change") that a saved chart can't recompute.
export type Visual = { datasetId: string; config: WidgetConfig; result: QueryResult; pinnable?: false };

// /api/chat streams one JSON object per line.
export type ChatEvent =
  | { type: "chat"; chatId: string }
  | { type: "status"; text: string }
  | { type: "visual"; visual: Visual }
  | { type: "text"; delta: string }
  | { type: "error"; message: string }
  | { type: "done"; messageId: string | null };
