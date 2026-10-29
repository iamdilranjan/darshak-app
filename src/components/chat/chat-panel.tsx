"use client";

import { ArrowUpIcon, CheckIcon, Loader2Icon, PinIcon, PlusIcon, SparklesIcon, SquareIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { LogoMark } from "@/components/brand/logo";
import { VisualCard } from "@/components/chat/visual-card";
import { VoiceInput } from "@/components/chat/voice-input";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import type { ChatEvent, Visual } from "@/lib/ai/events";
import type { Filter, WidgetConfig } from "@/lib/query/engine";
import { createClient } from "@/lib/supabase/client";

export type ChatSummary = { id: string; title: string };

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  visuals: Visual[];
  status?: string;
  error?: string;
  streaming?: boolean;
};

// The report's AI analyst: scoped to one dataset, aware of the report's filters,
// and able to pin any chart it makes into the report.
export function ChatPanel({
  datasetId,
  orgId,
  datasetName,
  chats: initialChats,
  suggestions,
  filters,
  aiReady,
  canSetUpAi = false,
  onPin,
  onClose,
  ask,
}: {
  // One report (datasetId), or every recent report in the workspace (orgId).
  datasetId?: string;
  orgId?: string;
  datasetName: string;
  chats: ChatSummary[];
  suggestions: string[];
  filters: Filter[];
  aiReady: boolean;
  canSetUpAi?: boolean;
  onPin?: (config: WidgetConfig) => Promise<void>;
  onClose?: () => void;
  // A question sent from elsewhere on the report (e.g. a chart's Explain button).
  ask?: { id: number; text: string } | null;
}) {
  const [chats, setChats] = useState(initialChats);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const streaming = messages.some((m) => m.streaming);

  const sendRef = useRef<(text: string) => void>(() => {});
  const askedRef = useRef<number | null>(null);
  useEffect(() => {
    if (!ask || askedRef.current === ask.id) return;
    askedRef.current = ask.id;
    sendRef.current(ask.text);
  }, [ask]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function openChat(id: string) {
    abortRef.current?.abort();
    if (!id) {
      setChatId(null);
      setMessages([]);
      return;
    }
    setChatId(id);
    setLoading(true);
    const { data } = await createClient()
      .from("chat_messages")
      .select("id, role, content, visuals")
      .eq("chat_id", id)
      .order("created_at");
    setMessages(
      (data ?? []).map((m) => ({ id: m.id, role: m.role as Message["role"], content: m.content, visuals: m.visuals as unknown as Visual[] })),
    );
    setLoading(false);
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question || streaming) return;
    setInput("");

    const assistantId = `a-${Date.now()}`;
    setMessages((ms) => [
      ...ms,
      { id: `u-${Date.now()}`, role: "user", content: question, visuals: [] },
      { id: assistantId, role: "assistant", content: "", visuals: [], status: "Thinking…", streaming: true },
    ]);
    const update = (fn: (m: Message) => Message) => setMessages((ms) => ms.map((m) => (m.id === assistantId ? fn(m) : m)));

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId, ...(datasetId ? { datasetId } : { orgId }), message: question, filters }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Something went wrong. Please try again.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as ChatEvent;
          if (event.type === "chat" && event.chatId !== chatId) {
            setChatId(event.chatId);
            setChats((cs) => (cs.some((c) => c.id === event.chatId) ? cs : [{ id: event.chatId, title: question.slice(0, 80) }, ...cs]));
          } else if (event.type === "status") update((m) => ({ ...m, status: event.text }));
          else if (event.type === "visual") update((m) => ({ ...m, visuals: [...m.visuals, event.visual] }));
          else if (event.type === "text") update((m) => ({ ...m, content: m.content + event.delta, status: undefined }));
          else if (event.type === "error") update((m) => ({ ...m, error: event.message }));
        }
      }
    } catch (e) {
      if (!controller.signal.aborted) update((m) => ({ ...m, error: e instanceof Error ? e.message : "Something went wrong." }));
    } finally {
      update((m) => ({ ...m, streaming: false, status: undefined }));
      abortRef.current = null;
    }
  }

  sendRef.current = send;

  return (
    <div className="flex h-full min-h-0 flex-col bg-card">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <SparklesIcon className="size-4 shrink-0 text-primary" />
        <p className="text-sm font-semibold text-foreground">Ask Darshak</p>
        <NativeSelect
          aria-label="Conversation"
          className="ml-auto w-40"
          value={chatId ?? ""}
          disabled={streaming}
          onChange={(e) => openChat(e.target.value)}
        >
          <option value="">New conversation</option>
          {chats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </NativeSelect>
        <Button variant="ghost" size="icon" className="size-8" aria-label="New conversation" disabled={streaming} onClick={() => openChat("")}>
          <PlusIcon className="size-4" />
        </Button>
        {onClose && (
          <Button variant="ghost" size="icon" className="size-8" aria-label="Close chat" onClick={onClose}>
            <XIcon className="size-4" />
          </Button>
        )}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {loading ? (
          <p className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" /> Loading…
          </p>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center px-2 pt-6 text-center">
            <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
              <SparklesIcon className="size-5" />
            </span>
            <p className="mt-3 text-sm font-semibold text-foreground">Ask anything about {datasetName}</p>
            <p className="mt-1 text-xs text-muted-foreground">Answers come with charts you can pin to this report. English, Hindi or Hinglish.</p>
            {!aiReady && (
              <p className="mt-3 rounded-md bg-[#FFF6E6] px-3 py-2 text-xs text-[#8A5700]">
                AI isn&apos;t set up yet.{" "}
                {canSetUpAi ? (
                  <a href="/app/settings#ai" className="font-medium underline underline-offset-2">
                    Add a Groq API key in Settings
                  </a>
                ) : (
                  "Ask a workspace owner or admin to add a Groq API key in Settings."
                )}
              </p>
            )}
            {aiReady && (
              <div className="mt-5 flex w-full flex-col gap-2">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="rounded-md border border-border bg-background px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-primary/40 hover:bg-accent/40"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="ml-auto max-w-[90%] rounded-lg rounded-tr-sm bg-primary px-3 py-2 text-sm text-primary-foreground">
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>
              ) : (
                <div key={m.id} className="flex gap-2">
                  <LogoMark className="size-6 shrink-0 [&_svg]:size-3.5" />
                  <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    {m.content && (
                      <div className="prose-chat text-sm leading-relaxed text-foreground">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                      </div>
                    )}
                    {m.visuals.map((v, i) => (
                      <VisualCard key={i} visual={v} onPin={onPin} />
                    ))}
                    {onPin && !m.status && m.visuals.filter((v) => v.pinnable !== false).length >= 2 && (
                      <PinAll visuals={m.visuals.filter((v) => v.pinnable !== false)} onPin={onPin} />
                    )}
                    {m.status && (
                      <p className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2Icon className="size-3.5 animate-spin text-primary" />
                        {m.status}
                      </p>
                    )}
                    {m.error && (
                      <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                        {m.error}
                      </p>
                    )}
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>

      <div className="border-t border-border p-3">
        {filters.length > 0 && (
          <p className="mb-1.5 text-[11px] text-[#8A5700]">Answers use the report&apos;s current filters.</p>
        )}
        <form
          className="flex items-end gap-2 rounded-lg border border-input bg-background p-1.5 shadow-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            maxLength={2000}
            disabled={!aiReady}
            placeholder="Ask a question…"
            aria-label="Your question"
            className="max-h-32 min-h-8 flex-1 resize-none bg-transparent px-2 py-1 text-sm outline-none [field-sizing:content] placeholder:text-muted-foreground disabled:opacity-60"
          />
          <VoiceInput disabled={!aiReady || streaming} onText={(text) => setInput(text)} />
          {streaming ? (
            <Button type="button" size="icon" variant="outline" className="size-8" aria-label="Stop" onClick={() => abortRef.current?.abort()}>
              <SquareIcon className="size-3 fill-current" />
            </Button>
          ) : (
            <Button type="submit" size="icon" className="size-8" aria-label="Send" disabled={!input.trim() || !aiReady}>
              <ArrowUpIcon />
            </Button>
          )}
        </form>
      </div>
    </div>
  );
}

// Pins every chart from one answer, in order — "build me a monthly review" in one click.
function PinAll({ visuals, onPin }: { visuals: Visual[]; onPin: (config: WidgetConfig) => Promise<void> }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      <Button
        variant={state === "done" ? "outline" : "default"}
        size="sm"
        disabled={state !== "idle"}
        onClick={async () => {
          setState("busy");
          try {
            for (const v of visuals) await onPin(v.config);
            setState("done");
          } catch (e) {
            setState("idle");
            setError(e instanceof Error ? e.message : "Couldn't add the charts.");
          }
        }}
      >
        {state === "busy" ? <Loader2Icon className="animate-spin" /> : state === "done" ? <CheckIcon /> : <PinIcon />}
        {state === "done" ? `Added ${visuals.length} to report` : `Add all ${visuals.length} to report`}
      </Button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
