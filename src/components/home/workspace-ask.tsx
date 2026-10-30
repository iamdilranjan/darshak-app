"use client";

import { SparklesIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { ChatPanel, type ChatSummary } from "@/components/chat/chat-panel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "Which report had the biggest change last month?",
  "Compare this month's numbers across all my reports",
  "Kaunsa product sabse zyada bik raha hai?",
];

// Home's "Ask Darshak" button: questions across every recent report, answered in a slide-in panel.
export function WorkspaceAsk({
  orgId,
  workspaceName,
  chats,
  aiReady,
  canSetUpAi,
}: {
  orgId: string;
  workspaceName: string;
  chats: ChatSummary[];
  aiReady: boolean;
  canSetUpAi: boolean;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <SparklesIcon className="text-primary" />
        Ask Darshak
      </Button>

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
        />
      </aside>
    </>
  );
}
