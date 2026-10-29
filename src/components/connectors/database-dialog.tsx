"use client";

import { CheckCircle2Icon, DatabaseIcon, Loader2Icon, PlayIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { BackToSources, useDialogOpen, type SourceDialogProps } from "@/components/connectors/source-dialog-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { createClient } from "@/lib/supabase/client";

type Saved = { id: string; name: string; engine: string; host: string; database: string };
type Form = {
  name: string;
  engine: "postgres" | "mysql";
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
  sslMode: "verify" | "require" | "disable";
  caCert: string;
};

const EMPTY: Form = { name: "", engine: "postgres", host: "", port: "5432", database: "", username: "", password: "", sslMode: "verify", caCert: "" };

async function call<T>(body: object): Promise<T> {
  const res = await fetch("/api/connectors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Request failed.");
  return json as T;
}

export function DatabaseDialog({ orgId, trigger, ...control }: { orgId: string } & SourceDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useDialogOpen(control);
  const [saved, setSaved] = useState<Saved[] | null>(null);
  const [connectionId, setConnectionId] = useState<string>("");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [preview, setPreview] = useState<{ columns: string[]; rows: unknown[][] } | null>(null);
  const [busy, setBusy] = useState<null | "test" | "save" | "preview" | "import">(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function applyConnections(data: Saved[]) {
    setSaved(data);
    setConnectionId(data[0]?.id ?? "");
    setAdding(!data.length);
  }

  // Load saved connections whenever the dialog opens (by its button or from the source picker).
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    createClient()
      .from("connections")
      .select("id, name, engine, host, database")
      .eq("org_id", orgId)
      .order("created_at")
      .then(({ data }) => !cancelled && applyConnections(data ?? []));
    return () => {
      cancelled = true;
    };
  }, [open, orgId]);

  const dbPayload = () => ({ ...form, port: Number(form.port) });

  async function run<T>(kind: NonNullable<typeof busy>, fn: () => Promise<T>) {
    setBusy(kind);
    setMessage(null);
    try {
      return await fn();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Something went wrong." });
    } finally {
      setBusy(null);
    }
  }

  async function test() {
    const ok = await run("test", () => call<{ ok: boolean }>({ action: "test", connection: dbPayload() }));
    if (ok) setMessage({ ok: true, text: "Connected successfully." });
  }

  async function save() {
    const res = await run("save", () => call<{ connection: Saved }>({ action: "save-connection", orgId, name: form.name, connection: dbPayload() }));
    if (!res) return;
    setSaved((s) => [...(s ?? []), res.connection]);
    setConnectionId(res.connection.id);
    setAdding(false);
    setForm(EMPTY);
    setMessage({ ok: true, text: "Connection saved. Now write a query." });
  }

  async function remove(id: string) {
    await createClient().from("connections").delete().eq("id", id);
    const rest = (saved ?? []).filter((c) => c.id !== id);
    setSaved(rest);
    setConnectionId(rest[0]?.id ?? "");
    if (!rest.length) setAdding(true);
  }

  async function runPreview() {
    const res = await run("preview", () => call<{ columns: string[]; rows: unknown[][] }>({ action: "preview", connectionId, query }));
    if (res) setPreview(res);
  }

  async function importData() {
    const res = await run("import", () => call<{ datasetId: string; truncated: boolean }>({ action: "import-db", orgId, connectionId, query, name }));
    if (res) router.push(`/app/reports/${res.datasetId}`);
  }

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) {
          setPreview(null);
          setMessage(null);
        }
      }}
    >
      {trigger !== null && (
        <DialogTrigger render={trigger ?? <Button variant="outline" />}>
          <DatabaseIcon className="text-[#2F80ED]" />
          Database
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <BackToSources onBack={control.onBack} disabled={!!busy} />
          <DialogTitle>Import from a database</DialogTitle>
          <DialogDescription>
            Connect PostgreSQL or MySQL and run a read-only SELECT query. The result becomes a report you can sync any time. Use a
            database user that only has read access.
          </DialogDescription>
        </DialogHeader>

        {saved === null ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" /> Loading connections…
          </p>
        ) : adding ? (
          <div className="flex flex-col gap-3 rounded-md border border-border p-4">
            <p className="text-sm font-semibold">New connection</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Type">
                <NativeSelect
                  value={form.engine}
                  onChange={(e) => {
                    const engine = e.target.value as Form["engine"];
                    set({ engine, port: engine === "mysql" ? "3306" : "5432" });
                  }}
                >
                  <option value="postgres">PostgreSQL</option>
                  <option value="mysql">MySQL</option>
                </NativeSelect>
              </Field>
              <Field label="Name (optional)">
                <Input value={form.name} placeholder="e.g. Production read replica" onChange={(e) => set({ name: e.target.value })} />
              </Field>
              <Field label="Host">
                <Input value={form.host} placeholder="db.example.com" onChange={(e) => set({ host: e.target.value })} />
              </Field>
              <Field label="Port">
                <Input value={form.port} inputMode="numeric" onChange={(e) => set({ port: e.target.value })} />
              </Field>
              <Field label="Database">
                <Input value={form.database} onChange={(e) => set({ database: e.target.value })} />
              </Field>
              <Field label="Username">
                <Input value={form.username} autoComplete="off" onChange={(e) => set({ username: e.target.value })} />
              </Field>
              <Field label="Password">
                <Input type="password" value={form.password} autoComplete="new-password" onChange={(e) => set({ password: e.target.value })} />
              </Field>
              <Field label="SSL">
                <NativeSelect value={form.sslMode} onChange={(e) => set({ sslMode: e.target.value as Form["sslMode"] })}>
                  <option value="verify">Verify certificate (recommended)</option>
                  <option value="require">Encrypt only — less secure</option>
                  <option value="disable">Off — not secure</option>
                </NativeSelect>
              </Field>
            </div>
            {form.sslMode === "verify" && (
              <Field label="CA certificate (optional)">
                <textarea
                  value={form.caCert}
                  onChange={(e) => set({ caCert: e.target.value })}
                  rows={3}
                  spellCheck={false}
                  placeholder="-----BEGIN CERTIFICATE----- … (needed for Supabase, AWS RDS and others with their own CA)"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs shadow-card outline-none placeholder:text-xs focus-visible:border-ring"
                />
              </Field>
            )}
            {form.sslMode !== "verify" && (
              <p className="rounded-md bg-[#FFF6E6] px-3 py-2 text-xs text-[#8A5700]">
                {form.sslMode === "require"
                  ? "Data is encrypted, but the server's identity isn't checked. Prefer pasting the CA certificate instead."
                  : "Data, including your password, travels unencrypted. Use only on trusted networks."}
              </p>
            )}
            <p className="text-xs text-muted-foreground">The password is encrypted before it&apos;s stored and is never shown again.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={test} disabled={!!busy || !form.host || !form.database || !form.username}>
                {busy === "test" && <Loader2Icon className="animate-spin" />}
                Test connection
              </Button>
              <Button onClick={save} disabled={!!busy || !form.host || !form.database || !form.username}>
                {busy === "save" && <Loader2Icon className="animate-spin" />}
                Save connection
              </Button>
              {saved.length > 0 && (
                <Button variant="ghost" onClick={() => setAdding(false)} disabled={!!busy}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <Field label="Connection" className="flex-1">
              <NativeSelect value={connectionId} onChange={(e) => setConnectionId(e.target.value)}>
                {saved.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.engine === "mysql" ? "MySQL" : "PostgreSQL"} · {c.database}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Button variant="ghost" size="icon" aria-label="Delete connection" onClick={() => remove(connectionId)} disabled={!!busy}>
              <Trash2Icon />
            </Button>
            <Button variant="outline" onClick={() => setAdding(true)} disabled={!!busy}>
              <PlusIcon />
              New
            </Button>
          </div>
        )}

        {saved && !adding && (
          <div className="flex flex-col gap-3">
            <Field label="Query">
              <textarea
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPreview(null);
                }}
                rows={5}
                spellCheck={false}
                placeholder={"SELECT order_date, region, category, revenue\nFROM orders\nWHERE order_date >= '2026-01-01'"}
                className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs shadow-card outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
              />
            </Field>
            <p className="text-xs text-muted-foreground">Only SELECT queries run, inside a read-only transaction, with a 20 second limit and up to 200,000 rows.</p>
            <div>
              <Button variant="outline" onClick={runPreview} disabled={!!busy || !query.trim() || !connectionId}>
                {busy === "preview" ? <Loader2Icon className="animate-spin" /> : <PlayIcon />}
                Preview
              </Button>
            </div>

            {preview && (
              <div className="max-h-56 overflow-auto rounded-md border border-border">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted text-left">
                    <tr>
                      {preview.columns.map((c) => (
                        <th key={c} className="px-2 py-1.5 font-medium whitespace-nowrap">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {preview.rows.map((r, i) => (
                      <tr key={i}>
                        {r.map((v, j) => (
                          <td key={j} className="max-w-48 truncate px-2 py-1">
                            {v === null ? <span className="text-muted-foreground">—</span> : String(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="border-t border-border px-2 py-1 text-[11px] text-muted-foreground">First {preview.rows.length} rows</p>
              </div>
            )}

            <Field label="Report name">
              <Input value={name} maxLength={200} placeholder="e.g. Orders 2026" onChange={(e) => setName(e.target.value)} />
            </Field>
          </div>
        )}

        {message && (
          <p className={message.ok ? "flex items-center gap-2 text-sm text-[#179F14]" : "rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"}>
            {message.ok && <CheckCircle2Icon className="size-4" />}
            {message.text}
          </p>
        )}

        {saved && !adding && (
          <DialogFooter>
            <Button onClick={importData} disabled={!!busy || !preview || !connectionId}>
              {busy === "import" && <Loader2Icon className="animate-spin" />}
              {busy === "import" ? "Importing…" : "Create report"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
