"use client";

import { CheckCircle2Icon, ChevronLeftIcon, ExternalLinkIcon, Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { BrandLogo } from "@/components/connectors/brand-logo";
import { useDialogOpen, type SourceDialogProps } from "@/components/connectors/source-dialog-state";
import { CreatingReport, FieldBlock, SOURCE_DIALOG_CLASS, SourceError, SourceFooter, SourceHeader, SourceSuccess } from "@/components/connectors/source-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { APPS, appInfo, type AppId } from "@/lib/connectors/apps/catalog";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Saved = { id: string; app: string; name: string };

async function call<T>(body: object): Promise<T> {
  const res = await fetch("/api/connectors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Request failed.");
  return json as T;
}

// Pick an app → Connect it (or reuse a saved connection) → Choose what to import.
export function AppDialog({ orgId, initialApp, ...control }: { orgId: string; initialApp?: AppId } & SourceDialogProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useDialogOpen(control);
  const [saved, setSaved] = useState<Saved[]>([]);
  // Opened from a specific app card (Connections page) it skips the app list.
  const [app, setApp] = useState<AppId | null>(initialApp ?? null);
  const [values, setValues] = useState<Record<string, string>>(initialApp ? { region: "in" } : {});
  const [connection, setConnection] = useState<Saved | null>(null);
  const [resource, setResource] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<"test" | "save" | null>(null);
  const [tested, setTested] = useState<string | null>(null);
  const [stage, setStage] = useState<0 | 1 | 2 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const info = app ? appInfo(app) : null;
  const step = stage !== null || connection ? 2 : app ? 1 : 0;

  useEffect(() => {
    if (!open) return;
    supabase
      .from("app_connections")
      .select("id, app, name")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .then(({ data }) => setSaved(data ?? []));
  }, [open, supabase, orgId]);

  function reset() {
    setApp(null);
    setValues({});
    setConnection(null);
    setResource("");
    setName("");
    setTested(null);
    setStage(null);
    setError(null);
  }

  const split = () => {
    const config: Record<string, string> = {};
    const secrets: Record<string, string> = {};
    for (const f of info?.fields ?? []) (f.secret ? secrets : config)[f.key] = values[f.key] ?? (f.options?.[0]?.value ?? "");
    return { config, secrets };
  };

  async function test() {
    if (!app) return;
    setBusy("test");
    setError(null);
    setTested(null);
    try {
      const { rows } = await call<{ rows: number }>({ action: "app-test", app, ...split() });
      setTested(`Connected — read ${rows} sample row${rows === 1 ? "" : "s"}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't connect.");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!app || !info) return;
    setBusy("save");
    setError(null);
    try {
      const { connection: c } = await call<{ connection: Saved }>({ action: "app-save", orgId, app, name: values.__name || info.name, ...split() });
      setSaved((s) => [c, ...s]);
      choose(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't connect.");
    } finally {
      setBusy(null);
    }
  }

  function choose(c: Saved) {
    const i = appInfo(c.app);
    setApp(c.app as AppId);
    setConnection(c);
    setResource(i?.resources[0].id ?? "");
    setName(i ? `${i.name} ${i.resources[0].label}` : "");
    setError(null);
  }

  async function create() {
    if (!connection) return;
    setError(null);
    setStage(0);
    const timers = [setTimeout(() => setStage(1), 2500), setTimeout(() => setStage(2), 5000)];
    try {
      const { datasetId } = await call<{ datasetId: string }>({ action: "app-import", orgId, connectionId: connection.id, resource, name });
      router.push(`/app/reports/${datasetId}`);
      router.refresh();
      setOpen(false);
      reset();
    } catch (e) {
      setStage(null);
      setError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      timers.forEach(clearTimeout);
    }
  }

  const missing = (info?.fields ?? []).some((f) => !f.options && !f.label.includes("optional") && !(values[f.key] ?? "").trim());

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (stage !== null || busy) return;
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogContent className={SOURCE_DIALOG_CLASS}>
        <SourceHeader
          source="app"
          logo={info ? <BrandLogo brand={info.id} /> : undefined}
          title={info?.name}
          step={step}
          onBack={control.onBack}
          busy={stage !== null || busy !== null}
          description={
            step === 0
              ? "Bring in data from the tools you run your business on. Reports stay live and refresh from the app."
              : step === 1
                ? `Connect ${info?.name}. Darshak only reads data, and the keys are stored encrypted.`
                : `Choose what to bring in from ${connection?.name}.`
          }
        />

        {stage !== null ? (
          <CreatingReport stage={stage} />
        ) : step === 0 ? (
          <div className="flex flex-col gap-4">
            {saved.length > 0 && (
              <FieldBlock label="Already connected">
                <div className="flex flex-wrap gap-2">
                  {saved.map((c) => (
                    <button key={c.id} type="button" onClick={() => choose(c)} className="flex items-center gap-2 rounded-md border border-border bg-card py-1.5 pr-3 pl-1.5 text-sm hover:border-primary/40">
                      <BrandLogo brand={c.app} size="sm" className="size-6 [&_svg]:size-3.5" />
                      <span className="font-medium">{c.name}</span>
                    </button>
                  ))}
                </div>
              </FieldBlock>
            )}
            <FieldBlock label="Connect an app">
              <div className="grid gap-2 sm:grid-cols-2">
                {APPS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setApp(a.id);
                      setValues({ region: "in" });
                    }}
                    className="flex items-center gap-3 rounded-md border border-border bg-card p-3 text-left shadow-card transition-colors hover:border-primary/40"
                  >
                    <BrandLogo brand={a.id} />
                    <span className="min-w-0">
                      <span className="text-sm font-semibold text-foreground">{a.name}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{a.blurb}</span>
                    </span>
                  </button>
                ))}
              </div>
            </FieldBlock>
          </div>
        ) : step === 1 && info ? (
          <form className="flex flex-col gap-4" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
            <ol className="list-decimal space-y-1 rounded-md bg-muted/50 py-3 pr-3 pl-8 text-xs text-muted-foreground">
              {info.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
              {info.docs && (
                <li className="list-none">
                  <a href={info.docs} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    {info.name} help
                    <ExternalLinkIcon className="size-3" />
                  </a>
                </li>
              )}
            </ol>
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldBlock label="Name in Darshak" className="sm:col-span-2">
                <Input value={values.__name ?? info.name} maxLength={80} onChange={(e) => setValues((v) => ({ ...v, __name: e.target.value }))} />
              </FieldBlock>
              {info.fields.map((f) => (
                <FieldBlock key={f.key} label={f.label} className={cn(f.multiline && "sm:col-span-2")}>
                  {f.options ? (
                    <NativeSelect value={values[f.key] ?? f.options[0].value} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}>
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </NativeSelect>
                  ) : f.multiline ? (
                    <textarea
                      rows={5}
                      spellCheck={false}
                      placeholder={f.placeholder}
                      value={values[f.key] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs shadow-card outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                    />
                  ) : (
                    <Input
                      // Dates get a date picker; keys use "new-password" so browsers don't autofill a saved login.
                      type={f.date ? "date" : f.secret ? "password" : "text"}
                      autoComplete={f.secret ? "new-password" : "off"}
                      data-1p-ignore
                      data-lpignore="true"
                      spellCheck={false}
                      placeholder={f.placeholder}
                      value={values[f.key] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    />
                  )}
                </FieldBlock>
              ))}
            </div>
            <SourceSuccess message={tested} />
          </form>
        ) : connection && info ? (
          <div className="flex flex-col gap-4">
            <p className="flex items-center gap-2 text-sm text-[#146E12]">
              <CheckCircle2Icon className="size-4" />
              {connection.name} is connected.
            </p>
            <FieldBlock label="What to import">
              <div className="flex flex-col gap-2">
                {info.resources.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={resource === r.id}
                    onClick={() => {
                      setResource(r.id);
                      setName(`${info.name} ${r.label}`);
                    }}
                    className={cn("rounded-md border p-3 text-left text-sm transition-colors", resource === r.id ? "border-primary bg-accent/40" : "border-border hover:border-primary/40")}
                  >
                    <span className="font-medium text-foreground">{r.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{r.hint}</span>
                  </button>
                ))}
              </div>
            </FieldBlock>
            <FieldBlock label="Report name">
              <Input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
            </FieldBlock>
          </div>
        ) : null}

        <SourceError message={error} />

        {stage === null && step > 0 && (
          <SourceFooter
            secondary={
              <Button
                variant="ghost"
                onClick={() => (connection ? (setConnection(null), setApp(saved.some((s) => s.id === connection.id) ? null : app)) : reset())}
                disabled={busy !== null}
              >
                <ChevronLeftIcon />
                Back
              </Button>
            }
            primary={
              step === 1 ? (
                <>
                  <Button variant="outline" onClick={test} disabled={busy !== null || missing}>
                    {busy === "test" && <Loader2Icon className="animate-spin" />}
                    Test connection
                  </Button>
                  <Button onClick={save} disabled={busy !== null || missing}>
                    {busy === "save" && <Loader2Icon className="animate-spin" />}
                    Save and continue
                  </Button>
                </>
              ) : (
                <Button onClick={create} disabled={!resource}>
                  Create report
                </Button>
              )
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
