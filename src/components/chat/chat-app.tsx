"use client";

import {
  ArrowUpIcon,
  DatabaseIcon,
  Loader2Icon,
  MessageSquarePlusIcon,
  MessagesSquareIcon,
  SparklesIcon,
  SquareIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { LogoMark } from "@/components/brand/logo";
import { VisualCard, type DashboardOption } from "@/components/chat/visual-card";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import type { ChatEvent, Visual } from "@/lib/ai/events";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type ChatDataset = { id: string; name: string; rowCount: number; suggestions: string[] };
export type ChatSummary = { id: string; title: string; datasetId: string | null; updatedAt: string };

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  visuals: Visual[];
  status?: string;
  error?: string;
  streaming?: boolean;
};

export function ChatApp({
  orgId,
  datasets,
  chats: initialChats,
  dashboards,
  initialChatId,
  initialDatasetId,
  aiReady,
}: {
  orgId: string;
  datasets: ChatDataset[];
  chats: ChatSummary[];
  dashboards: DashboardOption[];
  initialChatId: string | null;
  initialDatasetId: string | null;
  aiReady: boolean;
}) {
  const router = useRouter();
  const [chats, setChats] = useState(initialChats);
  const [chatId, setChatId] = useState<string | null>(initialChatId);
  const [datasetId, setDatasetId] = useState<string>(
    initialChats.find((c) => c.id === initialChatId)?.datasetId ?? initialDatasetId ?? datasets[0]?.id ?? "",
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingChat, setLoadingChat] = useState(Boolean(initialChatId));
  const [input, setInput] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const streaming = messages.some((m) => m.streaming);
  const dataset = datasets.find((d) => d.id === datasetId) ?? null;

  // Load an existing chat's messages.
  useEffect(() => {
    if (!initialChatId) return;
    let cancelled = false;
    createClient()
      .from("chat_messages")
      .select("id, role, content, visuals")
      .eq("chat_id", initialChatId)
      .order("created_at")
      .then(({ data }) => {
        if (cancelled) return;
        setMessages(
          (data ?? []).map((m) => ({
            id: m.id,
            role: m.role as Message["role"],
            content: m.content,
            visuals: m.visuals as unknown as Visual[],
          })),
        );
        setLoadingChat(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialChatId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function openChat(id: string | null) {
    abortRef.current?.abort();
    router.push(id ? `/app/chat?chat=${id}` : `/app/chat${datasetId ? `?dataset=${datasetId}` : ""}`);
  }

  async function deleteChat(id: string) {
    await createClient().from("chats").delete().eq("id", id);
    setChats((cs) => cs.filter((c) => c.id !== id));
    if (id === chatId) openChat(null);
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question || streaming || !datasetId) return;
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
        body: JSON.stringify({ chatId, datasetId, message: question }),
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
            window.history.replaceState(null, "", `/app/chat?chat=${event.chatId}`);
            setChats((cs) =>
              cs.some((c) => c.id === event.chatId)
                ? cs
                : [{ id: event.chatId, title: question.slice(0, 80), datasetId, updatedAt: new Date().toISOString() }, ...cs],
            );
          } else if (event.type === "status") update((m) => ({ ...m, status: event.text }));
          else if (event.type === "visual") update((m) => ({ ...m, visuals: [...m.visuals, event.visual] }));
          else if (event.type === "text") update((m) => ({ ...m, content: m.content + event.delta, status: undefined }));
          else if (event.type === "error") update((m) => ({ ...m, error: event.message }));
        }
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        update((m) => ({ ...m, error: e instanceof Error ? e.message : "Something went wrong." }));
      }
    } finally {
      update((m) => ({ ...m, streaming: false, status: undefined }));
      abortRef.current = null;
    }
  }

  const currentChat = chats.find((c) => c.id === chatId);
  const lockedDataset = Boolean(chatId && messages.length);

  return (
    <div className="flex h-[calc(100svh-3.5rem)] min-h-0">
      {/* Chat history */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
        <div className="p-3">
          <Button className="w-full" onClick={() => openChat(null)}>
            <MessageSquarePlusIcon />
            New chat
          </Button>
        </div>
        <p className="px-4 pt-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Recent</p>
        <nav className="flex-1 overflow-y-auto px-2 pb-3">
          {chats.length === 0 && <p className="px-2 py-2 text-xs text-muted-foreground">Your conversations will appear here.</p>}
          {chats.map((c) => (
            <div
              key={c.id}
              className={cn(
                "group flex items-center rounded-md transition-colors",
                c.id === chatId ? "bg-accent text-accent-foreground" : "hover:bg-muted",
              )}
            >
              <button type="button" onClick={() => openChat(c.id)} className="min-w-0 flex-1 truncate px-2.5 py-2 text-left text-sm">
                {c.title}
              </button>
              <button
                type="button"
                aria-label={`Delete chat ${c.title}`}
                onClick={() => deleteChat(c.id)}
                className="mr-1 hidden rounded p-1 text-muted-foreground hover:text-destructive group-hover:block"
              >
                <Trash2Icon className="size-3.5" />
              </button>
            </div>
          ))}
        </nav>
      </aside>

      {/* Conversation */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-2.5">
          <MessagesSquareIcon className="size-4 shrink-0 text-muted-foreground" />
          <p className="min-w-0 flex-1 truncate text-sm font-medium">{currentChat?.title ?? "New chat"}</p>
          <div className="flex items-center gap-2">
            <DatabaseIcon className="size-4 text-muted-foreground" />
            <NativeSelect
              aria-label="Dataset"
              className="w-44 sm:w-56"
              value={datasetId}
              disabled={lockedDataset || streaming}
              onChange={(e) => setDatasetId(e.target.value)}
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="New chat" onClick={() => openChat(null)}>
            <MessageSquarePlusIcon />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
            {loadingChat ? (
              <p className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
                <Loader2Icon className="size-4 animate-spin" /> Loading conversation…
              </p>
            ) : messages.length === 0 ? (
              <EmptyState dataset={dataset} aiReady={aiReady} onAsk={send} />
            ) : (
              messages.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="ml-auto max-w-[85%] rounded-lg rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                ) : (
                  <AssistantMessage key={m.id} message={m} orgId={orgId} dashboards={dashboards} />
                ),
              )
            )}
            <div ref={endRef} />
          </div>
        </div>

        {/* Composer */}
        <div className="border-t border-border bg-card px-4 py-3">
          <form
            className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-lg border border-input bg-background p-2 shadow-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20"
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
              disabled={!aiReady || !datasetId}
              placeholder={dataset ? `Ask anything about ${dataset.name}…` : "Upload a dataset to start chatting"}
              aria-label="Your question"
              className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none [field-sizing:content] placeholder:text-muted-foreground disabled:opacity-60"
            />
            {streaming ? (
              <Button type="button" size="icon" variant="outline" aria-label="Stop" onClick={() => abortRef.current?.abort()}>
                <SquareIcon className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button type="submit" size="icon" aria-label="Send" disabled={!input.trim() || !aiReady || !datasetId}>
                <ArrowUpIcon />
              </Button>
            )}
          </form>
          <p className="mx-auto mt-1.5 max-w-3xl text-center text-[11px] text-muted-foreground">
            Darshak calculates every number from your data and shows the query behind it. Enter to send · Shift+Enter for a new line.
          </p>
        </div>
      </section>
    </div>
  );
}

function AssistantMessage({ message, orgId, dashboards }: { message: Message; orgId: string; dashboards: DashboardOption[] }) {
  return (
    <div className="flex gap-3">
      <LogoMark className="size-7 shrink-0 [&_svg]:size-4" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {message.content && (
          <div className="prose-chat text-sm leading-relaxed text-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}
        {message.visuals.map((v, i) => (
          <VisualCard key={i} visual={v} orgId={orgId} dashboards={dashboards} />
        ))}
        {message.status && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin text-primary" />
            {message.status}
          </p>
        )}
        {message.error && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {message.error}
          </p>
        )}
      </div>
    </div>
  );
}

function EmptyState({ dataset, aiReady, onAsk }: { dataset: ChatDataset | null; aiReady: boolean; onAsk: (q: string) => void }) {
  const suggestions = useMemo(() => dataset?.suggestions ?? [], [dataset]);
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-lg bg-accent text-primary">
        <SparklesIcon className="size-6" />
      </span>
      <h1 className="mt-5 text-xl font-bold tracking-tight text-foreground">
        {dataset ? `Ask anything about ${dataset.name}` : "Upload a dataset to start"}
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        {dataset
          ? `Darshak will analyze ${dataset.rowCount.toLocaleString("en-IN")} rows and answer with charts. English, Hindi or Hinglish — your choice.`
          : "Chat works on your uploaded files. Add one from the Datasets page."}
      </p>
      {!aiReady && (
        <p className="mt-4 rounded-md bg-[#FFF6E6] px-3 py-2 text-sm text-[#8A5700]">
          AI chat isn&apos;t set up yet: add <code className="font-mono">GROQ_API_KEY</code> to the server environment.
        </p>
      )}
      {dataset && aiReady && (
        <div className="mt-8 grid w-full max-w-xl gap-2 sm:grid-cols-2">
          {suggestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onAsk(q)}
              className="rounded-md border border-border bg-card px-4 py-3 text-left text-sm text-foreground shadow-card transition-colors hover:border-primary/40 hover:bg-accent/40"
            >
              {q}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
