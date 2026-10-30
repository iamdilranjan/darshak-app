"use client";

import { CheckCircle2Icon, ExternalLinkIcon, KeyRoundIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { removeAiKey, saveAiKey, updateWorkspace } from "@/app/app/actions";
import { ActionButton } from "@/components/app/action-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

const textarea =
  "min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-card outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-60";

export const AI_MODELS = [
  { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B — best answers (recommended)" },
  { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B — faster, cheaper" },
  { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B" },
];

function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const save = (run: () => Promise<{ error?: string }>, okText: string, after?: () => void) =>
    start(async () => {
      const res = await run();
      setStatus(res.error ? { ok: false, text: res.error } : { ok: true, text: okText });
      if (!res.error) {
        after?.();
        router.refresh();
      }
    });
  return { pending, status, save };
}

function Status({ status }: { status: { ok: boolean; text: string } | null }) {
  if (!status) return null;
  return (
    <p role="status" className={status.ok ? "flex items-center gap-1.5 text-sm text-[#157F12]" : "text-sm text-destructive"}>
      {status.ok && <CheckCircle2Icon className="size-4" />}
      {status.text}
    </p>
  );
}

export function WorkspaceForm({ orgId, name, aiContext, canEdit }: { orgId: string; name: string; aiContext: string; canEdit: boolean }) {
  const [values, setValues] = useState({ name, aiContext });
  const { pending, status, save } = useSave();

  if (!canEdit) {
    return (
      <dl className="flex flex-col gap-4 text-sm">
        <div>
          <dt className="text-xs font-medium text-muted-foreground">Workspace name</dt>
          <dd className="mt-0.5 text-foreground">{name}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground">Business context for the AI</dt>
          <dd className="mt-0.5 whitespace-pre-wrap text-foreground">{aiContext || "Not added yet."}</dd>
        </div>
        <p className="text-xs text-muted-foreground">Only owners and admins can change these.</p>
      </dl>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save(() => updateWorkspace({ orgId, ...values }), "Saved.");
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ws-name">Workspace name</Label>
        <Input
          id="ws-name"
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
          maxLength={100}
          disabled={!canEdit}
          className="max-w-md"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ws-context">Business context for the AI</Label>
        <p className="text-xs text-muted-foreground">
          Tell Darshak about your business so answers use your words — what you sell, your financial year, what &ldquo;revenue&rdquo; means for you, targets.
        </p>
        <textarea
          id="ws-context"
          className={textarea}
          value={values.aiContext}
          onChange={(e) => setValues((v) => ({ ...v, aiContext: e.target.value }))}
          maxLength={2000}
          disabled={!canEdit}
          placeholder="We are a D2C skincare brand in India. Financial year starts in April. Revenue = order value after discounts, before GST. Monthly target: ₹10L."
        />
        <p className="text-right text-[11px] text-muted-foreground">{values.aiContext.length} / 2000</p>
      </div>
      {canEdit ? (
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending && <Loader2Icon className="animate-spin" />}
            Save changes
          </Button>
          <Status status={status} />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Only owners and admins can change these.</p>
      )}
    </form>
  );
}

export function AiKeyForm({
  orgId,
  canEdit,
  saved,
  platform,
}: {
  orgId: string;
  canEdit: boolean;
  saved: { hint: string | null; model: string | null } | null;
  platform: boolean;
}) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(saved?.model ?? AI_MODELS[0].id);
  const { pending, status, save } = useSave();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-md border border-border bg-muted/40 p-3">
        <KeyRoundIcon className="mt-0.5 size-4 shrink-0 text-primary" />
        <div className="text-sm">
          {saved ? (
            <>
              <p className="font-medium text-foreground">Using this workspace&apos;s own Groq key ••••{saved.hint}</p>
              <p className="text-xs text-muted-foreground">
                Model: {saved.model ?? AI_MODELS[0].id}. AI answers are billed to your Groq account, so the plan&apos;s daily AI limit doesn&apos;t apply.
              </p>
            </>
          ) : platform ? (
            <>
              <p className="font-medium text-foreground">Using Darshak&apos;s built-in AI</p>
              <p className="text-xs text-muted-foreground">Answers count toward your plan&apos;s daily limit. Add your own key below to remove the limit.</p>
            </>
          ) : (
            <>
              <p className="font-medium text-foreground">AI isn&apos;t set up yet</p>
              <p className="text-xs text-muted-foreground">Add a Groq API key below to turn on Ask Darshak for everyone in this workspace.</p>
            </>
          )}
        </div>
      </div>

      {canEdit ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save(() => saveAiKey({ orgId, apiKey, model }), "Key checked with Groq and saved.", () => setApiKey(""));
          }}
        >
          <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
            <li>
              Open{" "}
              <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
                console.groq.com/keys
                <ExternalLinkIcon className="size-3" />
              </a>{" "}
              and sign in (free).
            </li>
            <li>Press &ldquo;Create API Key&rdquo;, name it &ldquo;Darshak&rdquo;, and copy it (it starts with gsk_).</li>
            <li>Paste it here. We check it with Groq, then store it encrypted — no one can see it again, including you.</li>
          </ol>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-key">{saved ? "Replace key" : "Groq API key"}</Label>
              <Input
                id="ai-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="gsk_…"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-model">Model</Label>
              <NativeSelect id="ai-model" value={model} onChange={(e) => setModel(e.target.value)}>
                {AI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={pending || !apiKey.trim()}>
              {pending && <Loader2Icon className="animate-spin" />}
              {saved ? "Check and replace key" : "Check and save key"}
            </Button>
            {saved && (
              <ActionButton
                variant="ghost"
                size="default"
                run={() => removeAiKey(orgId)}
                confirm={{
                  title: "Remove the workspace AI key?",
                  text: platform
                    ? "Ask Darshak will switch to the built-in AI, which counts toward your plan's daily limit."
                    : "Ask Darshak will stop working until a new key is added.",
                  action: "Remove key",
                }}
              >
                <Trash2Icon />
                Remove key
              </ActionButton>
            )}
            <Status status={status} />
          </div>
        </form>
      ) : (
        <p className="text-xs text-muted-foreground">Only owners and admins can change the AI key.</p>
      )}
    </div>
  );
}
