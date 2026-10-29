"use client";

import { Loader2Icon, SendIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";

export type Comment = { id: string; widgetId: string; userId: string; body: string; createdAt: string };
export type Teammate = { id: string; name: string };

// Loads a report's chart comments once and keeps them in sync with what this person adds or deletes.
export function useComments(datasetId: string, orgId: string) {
  const supabase = useMemo(() => createClient(), []);
  const [comments, setComments] = useState<Comment[]>([]);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("widget_comments")
      .select("id, widget_id, user_id, body, created_at")
      .eq("dataset_id", datasetId)
      .order("created_at")
      .then(({ data }) => {
        if (cancelled || !data) return;
        setComments(data.map((c) => ({ id: c.id, widgetId: c.widget_id, userId: c.user_id, body: c.body, createdAt: c.created_at })));
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, datasetId]);

  const add = useCallback(
    async (widgetId: string, body: string) => {
      const { data, error } = await supabase
        .from("widget_comments")
        .insert({ org_id: orgId, dataset_id: datasetId, widget_id: widgetId, body })
        .select("id, widget_id, user_id, body, created_at")
        .single();
      if (error || !data) throw new Error(error?.message ?? "Couldn't post the comment.");
      setComments((cs) => [...cs, { id: data.id, widgetId: data.widget_id, userId: data.user_id, body: data.body, createdAt: data.created_at }]);
    },
    [supabase, orgId, datasetId],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("widget_comments").delete().eq("id", id);
      if (!error) setComments((cs) => cs.filter((c) => c.id !== id));
    },
    [supabase],
  );

  const countFor = useCallback((widgetId: string) => comments.filter((c) => c.widgetId === widgetId).length, [comments]);
  return { comments, add, remove, countFor };
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// "@Rahul why the dip?" — names of teammates are highlighted.
function Body({ text, team }: { text: string; team: Teammate[] }) {
  const names = team.map((t) => t.name).sort((a, b) => b.length - a.length);
  if (!names.length) return <>{text}</>;
  const pattern = new RegExp(`(@(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")}))`, "g");
  return (
    <>
      {text.split(pattern).map((part, i) =>
        part.startsWith("@") && names.includes(part.slice(1)) ? (
          <span key={i} className="rounded bg-primary/10 px-0.5 font-medium text-primary">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function CommentsDialog({
  open,
  onOpenChange,
  title,
  comments,
  team,
  userId,
  canManage,
  onAdd,
  onRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  comments: Comment[];
  team: Teammate[];
  userId: string;
  canManage: boolean;
  onAdd: (body: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameOf = new Map(team.map((t) => [t.id, t.name]));

  async function post() {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    try {
      await onAdd(body);
      setText("");
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't post the comment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Comments</DialogTitle>
          <DialogDescription className="truncate">{title}</DialogDescription>
        </DialogHeader>

        <ul className="flex max-h-80 flex-col gap-3 overflow-y-auto">
          {comments.length === 0 && <li className="text-sm text-muted-foreground">No comments yet. Ask a question or note what you see.</li>}
          {comments.map((c) => (
            <li key={c.id} className="group flex flex-col gap-0.5 rounded-md bg-muted/50 px-3 py-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-foreground">{nameOf.get(c.userId) ?? "Former member"}</span>
                <span className="text-muted-foreground">{when(c.createdAt)}</span>
                {(c.userId === userId || canManage) && (
                  <button
                    type="button"
                    onClick={() => onRemove(c.id)}
                    aria-label="Delete comment"
                    className="ml-auto rounded p-0.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100"
                  >
                    <Trash2Icon className="size-3.5" />
                  </button>
                )}
              </div>
              <p className="text-sm whitespace-pre-wrap text-foreground">
                <Body text={c.body} team={team} />
              </p>
            </li>
          ))}
        </ul>

        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            post();
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) post();
            }}
            maxLength={2000}
            rows={3}
            placeholder="Why did this dip in March? @mention a teammate"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-card outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          {team.length > 1 && (
            <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              Mention:
              {team
                .filter((t) => t.id !== userId)
                .slice(0, 8)
                .map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setText((v) => `${v}${v && !v.endsWith(" ") ? " " : ""}@${t.name} `)}
                    className="rounded bg-muted px-1.5 py-0.5 font-medium text-foreground hover:bg-accent"
                  >
                    @{t.name}
                  </button>
                ))}
            </div>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="self-end" disabled={busy || !text.trim()}>
            {busy ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
            Post
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
