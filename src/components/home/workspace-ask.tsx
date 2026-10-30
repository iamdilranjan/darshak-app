"use client";

import { ArrowRightIcon, HistoryIcon, MessageSquareTextIcon, SparklesIcon } from "lucide-react";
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
      <section className="overflow-hidden rounded-md border border-border bg-card shadow-card transition-shadow focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/15">
        <form
          className="flex h-14 items-center gap-3 pr-2.5 pl-4"
          onSubmit={(e) => {
            e.preventDefault();
            go(input);
          }}
        >
          <SparklesIcon className="size-[18px] shrink-0 text-primary" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Darshak anything about your business…"
            aria-label="Question about all reports"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-[#94A3B8]"
          />
          <Button type="submit" size="sm" disabled={!input.trim()}>
            Ask
          </Button>
        </form>
        <div className="border-t border-border py-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => go(s)}
              className="group flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-foreground dark:text-muted-foreground dark:hover:bg-muted"
            >
              <MessageSquareTextIcon className="size-4 shrink-0 text-[#94A3B8] group-hover:text-primary" />
              <span className="min-w-0 flex-1 truncate">{s}</span>
              <ArrowRightIcon className="size-4 shrink-0 text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border bg-[#F8FAFC] px-4 py-2 text-xs text-muted-foreground dark:bg-muted/40">
          <span>Answers come from your {Math.min(reportCount, 8)} most recent reports</span>
          {chats.length > 0 && (
            <button type="button" onClick={() => setOpen(true)} className="flex shrink-0 items-center gap-1.5 font-medium hover:text-foreground">
              <HistoryIcon className="size-3.5" />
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
