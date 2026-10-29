"use client";

import { ChevronLeftIcon, DatabaseIcon, Loader2Icon, PlayIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useDialogOpen, type SourceDialogProps } from "@/components/connectors/source-dialog-state";
import {
  CreatingReport,
  FieldBlock,
  SOURCE_DIALOG_CLASS,
  SourceError,
  SourceFooter,
  SourceHeader,
  SourceSuccess,
} from "@/components/connectors/source-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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

// Connect → Write query → Create report.
export function DatabaseDialog({ orgId, trigger, ...control }: { orgId: string } & SourceDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useDialogOpen(control);
  const [saved, setSaved] = useState<Saved[] | null>(null);
  const [connectionId, setConnectionId] = useState("");
  const [step, setStep] = useState<0 | 1>(0);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [preview, setPreview] = useState<{ columns: string[]; rows: unknown[][] } | null>(null);
  const [busy, setBusy] = useState<null | "test" | "save" | "preview">(null);
  const [stage, setStage] = useState<0 | 1 | 2 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function applyConnections(data: Saved[]) {
    setSaved(data);
    setConnectionId(data[0]?.id ?? "");
    setAdding(!data.length);
    // With a saved connection, start straight at the query.
    setStep(data.length ? 1 : 0);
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

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const dbPayload = () => ({ ...form, port: Number(form.port) });
  const formReady = Boolean(form.host && form.database && form.username);

  async function run<T>(kind: NonNullable<typeof busy>, fn: () => Promise<T>) {
    setBusy(kind);
    setError(null);
    setSuccess(null);
    try {
      return await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function test() {
    if (await run("test", () => call({ action: "test", connection: dbPayload() }))) setSuccess("Connected successfully.");
  }

  async function saveAndContinue() {
    const res = await run("save", () => call<{ connection: Saved }>({ action: "save-connection", orgId, name: form.name, connection: dbPayload() }));
    if (!res) return;
    setSaved((s) => [...(s ?? []), res.connection]);
    setConnectionId(res.connection.id);
    setAdding(false);
    setForm(EMPTY);
    setStep(1);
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

  async function create() {
    setError(null);
    setStage(0);
    const timers = [setTimeout(() => setStage(1), 1500), setTimeout(() => setStage(2), 3000)];
    try {
      const res = await call<{ datasetId: string }>({ action: "import-db", orgId, connectionId, query, name });
      router.push(`/app/reports/${res.datasetId}`);
      router.refresh();
      setOpen(false);
    } catch (e) {
      setStage(null);
      setError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      timers.forEach(clearTimeout);
    }
  }

  const loading = saved === null;
  const working = busy !== null || stage !== null;
  const connection = saved?.find((c) => c.id === connectionId);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (working) return;
        setOpen(next);
        if (!next) {
          setPreview(null);
          setError(null);
          setSuccess(null);
          setStage(null);
        }
      }}
    >
      {trigger !== null && (
        <DialogTrigger render={trigger ?? <Button variant="outline" />}>
          <DatabaseIcon className="text-[#2F80ED]" />
          Database
        </DialogTrigger>
      )}
      <DialogContent className={SOURCE_DIALOG_CLASS}>
        <SourceHeader
          source="database"
          step={stage !== null ? 2 : step}
          onBack={control.onBack}
          busy={working}
          description={
            step === 0
              ? "Connect PostgreSQL or MySQL. Use a database user that only has read access — the password is encrypted and never shown again."
              : "Write a read-only SELECT query. It runs in a read-only transaction, with a 20 second limit and up to 200,000 rows."
          }
        />

        {stage !== null ? (
          <CreatingReport stage={stage} />
        ) : loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" /> Loading connections…
          </p>
        ) : step === 0 ? (
          adding ? (
            <div className="flex flex-col gap-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldBlock label="Type">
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
                </FieldBlock>
                <FieldBlock label="Connection name (optional)">
                  <Input value={form.name} placeholder="e.g. Sales read replica" onChange={(e) => set({ name: e.target.value })} />
                </FieldBlock>
                <FieldBlock label="Host">
                  <Input value={form.host} placeholder="db.example.com" onChange={(e) => set({ host: e.target.value })} />
                </FieldBlock>
                <FieldBlock label="Port">
                  <Input value={form.port} inputMode="numeric" onChange={(e) => set({ port: e.target.value })} />
                </FieldBlock>
                <FieldBlock label="Database">
                  <Input value={form.database} onChange={(e) => set({ database: e.target.value })} />
                </FieldBlock>
                <FieldBlock label="Username">
                  <Input value={form.username} autoComplete="off" onChange={(e) => set({ username: e.target.value })} />
                </FieldBlock>
                <FieldBlock label="Password">
                  <Input type="password" value={form.password} autoComplete="new-password" onChange={(e) => set({ password: e.target.value })} />
                </FieldBlock>
                <FieldBlock label="SSL">
                  <NativeSelect value={form.sslMode} onChange={(e) => set({ sslMode: e.target.value as Form["sslMode"] })}>
                    <option value="verify">Verify certificate (recommended)</option>
                    <option value="require">Encrypt only — less secure</option>
                    <option value="disable">Off — not secure</option>
                  </NativeSelect>
                </FieldBlock>
              </div>
              {form.sslMode === "verify" ? (
                <FieldBlock label="CA certificate (optional)" hint="Needed for providers with their own certificate authority, like Supabase or AWS RDS.">
                  <textarea
                    value={form.caCert}
                    onChange={(e) => set({ caCert: e.target.value })}
                    rows={3}
                    spellCheck={false}
                    placeholder="-----BEGIN CERTIFICATE-----"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs shadow-card outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                  />
                </FieldBlock>
              ) : (
                <p className="rounded-md bg-[#FFF6E6] px-3 py-2 text-xs text-[#8A5700]">
                  {form.sslMode === "require"
                    ? "Data is encrypted, but the server's identity isn't checked. Prefer pasting the CA certificate instead."
                    : "Data, including your password, travels unencrypted. Use only on trusted networks."}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-end gap-2">
              <FieldBlock label="Saved connection" className="flex-1">
                <NativeSelect value={connectionId} onChange={(e) => setConnectionId(e.target.value)}>
                  {saved.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.engine === "mysql" ? "MySQL" : "PostgreSQL"} · {c.database}
                    </option>
                  ))}
                </NativeSelect>
              </FieldBlock>
              <Button variant="ghost" size="icon" aria-label="Delete connection" onClick={() => remove(connectionId)}>
                <Trash2Icon />
              </Button>
              <Button variant="outline" onClick={() => setAdding(true)}>
                <PlusIcon />
                New
              </Button>
            </div>
          )
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
              <DatabaseIcon className="size-4 text-[#2F80ED]" />
              <span className="min-w-0 flex-1 truncate">
                {connection?.name} <span className="text-muted-foreground">· {connection?.database}</span>
              </span>
              <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setStep(0)}>
                Change
              </button>
            </div>
            <FieldBlock label="Query">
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
            </FieldBlock>
            <div>
              <Button variant="outline" onClick={runPreview} disabled={!!busy || !query.trim()}>
                {busy === "preview" ? <Loader2Icon className="animate-spin" /> : <PlayIcon />}
                Preview results
              </Button>
            </div>
            {preview && (
              <div className="max-h-52 overflow-auto rounded-md border border-border">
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
            <FieldBlock label="Report name">
              <Input value={name} maxLength={200} placeholder="e.g. Orders 2026" onChange={(e) => setName(e.target.value)} />
            </FieldBlock>
          </div>
        )}

        <SourceSuccess message={success} />
        <SourceError message={error} />

        {stage === null && !loading && (
          <SourceFooter
            secondary={
              step === 1 ? (
                <Button variant="ghost" onClick={() => setStep(0)} disabled={working}>
                  <ChevronLeftIcon />
                  Back
                </Button>
              ) : adding ? (
                <div className="flex gap-2">
                  {saved.length > 0 && (
                    <Button variant="ghost" onClick={() => setAdding(false)} disabled={working}>
                      Cancel
                    </Button>
                  )}
                  <Button variant="outline" onClick={test} disabled={working || !formReady}>
                    {busy === "test" && <Loader2Icon className="animate-spin" />}
                    Test connection
                  </Button>
                </div>
              ) : null
            }
            primary={
              step === 1 ? (
                <Button onClick={create} disabled={working || !preview}>
                  Create report
                </Button>
              ) : adding ? (
                <Button onClick={saveAndContinue} disabled={working || !formReady}>
                  {busy === "save" && <Loader2Icon className="animate-spin" />}
                  Save and continue
                </Button>
              ) : (
                <Button onClick={() => setStep(1)} disabled={!connectionId}>
                  Continue
                </Button>
              )
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
