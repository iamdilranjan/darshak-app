"use client";

import { ArrowUpIcon, SparklesIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { ChatPanel, type ChatSummary } from "@/components/chat/chat-panel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "Which report had the biggest change last month?",
  "Compare this month's numbers across all my reports",
  "Kaunsa product sabse zyada bik raha hai?",
];

// Home's AI box: one question across every recent report, answered in a slide-in panel.
export function WorkspaceAsk({
  orgId,
  workspaceName,
  reportCount,
  chats,
  aiReady,
  canSetUpAi,
}: {
  orgId: string;
  workspaceName: string;
  reportCount: number;
  chats: ChatSummary[];
  aiReady: boolean;
  canSetUpAi: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [ask, setAsk] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (text: string) => {
    if (!text.trim()) return;
    setAsk({ id: Date.now(), text: text.trim() });
    setInput("");
    setOpen(true);
  };

  return (
    <>
      <section className="flex flex-col gap-3 rounded-md border border-primary/25 bg-gradient-to-br from-primary/[0.06] to-transparent p-4 shadow-card">
        <div className="flex items-center gap-2">
          <SparklesIcon className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Ask across all your reports</h2>
          <span className="text-xs text-muted-foreground">· looks at the {Math.min(reportCount, 8)} most recent</span>
        </div>
        <form
          className="flex items-center gap-2 rounded-lg border border-input bg-background p-1.5 shadow-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20"
          onSubmit={(e) => {
            e.preventDefault();
            go(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about anything in ${workspaceName}…`}
            aria-label="Question about all reports"
            className="min-w-0 flex-1 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit" size="icon" className="size-8" aria-label="Ask" disabled={!input.trim()}>
            <ArrowUpIcon />
          </Button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => go(s)}
              className="rounded-full border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {s}
            </button>
          ))}
          {chats.length > 0 && (
            <button type="button" onClick={() => setOpen(true)} className="px-1 text-xs font-medium text-primary hover:underline">
              Past chats ({chats.length})
            </button>
          )}
        </div>
      </section>

      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn("fixed inset-0 z-40 bg-black/20 transition-opacity duration-200", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <aside
        role="dialog"
        aria-label="Ask Darshak about all reports"
        inert={!open}
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-card shadow-card-lg transition-transform duration-300 ease-out sm:w-[480px]",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <ChatPanel
          orgId={orgId}
          datasetName={`all reports in ${workspaceName}`}
          chats={chats}
          suggestions={SUGGESTIONS}
          filters={[]}
          aiReady={aiReady}
          canSetUpAi={canSetUpAi}
          onClose={() => setOpen(false)}
          ask={ask}
        />
      </aside>
    </>
  );
}
