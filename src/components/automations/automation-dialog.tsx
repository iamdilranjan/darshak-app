"use client";

import { BellRingIcon, CalendarClockIcon, Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveAutomation } from "@/app/app/automations/actions";
import { FieldBlock } from "@/components/connectors/source-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { describeCondition, describeSchedule, WEEKDAYS, type AlertCondition, type AutomationKind, type Schedule } from "@/lib/automations/rules";
import { cn } from "@/lib/utils";

export type ReportChoice = { id: string; name: string; numbers: string[]; hasDate: boolean };
export type Person = { email: string; name: string };

export type AutomationDraft = {
  id?: string;
  datasetId: string;
  name: string;
  kind: AutomationKind;
  schedule: Schedule;
  condition: AlertCondition;
  aiSummary: boolean;
  recipients: string[];
};

const HOURS = Array.from({ length: 24 }, (_, h) => ({ h, label: `${((h + 11) % 12) + 1}:00 ${h < 12 ? "AM" : "PM"}` }));

export function emptyDraft(reports: ReportChoice[], me: string, datasetId?: string): AutomationDraft {
  const report = reports.find((r) => r.id === datasetId) ?? reports[0];
  return {
    datasetId: report?.id ?? "",
    name: report ? `${report.name} — daily summary` : "Daily summary",
    kind: "digest",
    schedule: { frequency: "daily", hour: 9 },
    condition: { measure: { field: report?.numbers[0] ?? null, agg: report?.numbers[0] ? "sum" : "count" }, period: "day", op: "drop_pct", value: 20 },
    aiSummary: true,
    recipients: [me],
  };
}

export function AutomationDialog({
  open,
  onOpenChange,
  orgId,
  reports,
  people,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string;
  reports: ReportChoice[];
  people: Person[];
  initial: AutomationDraft;
}) {
  const router = useRouter();
  const [d, setD] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const report = reports.find((r) => r.id === d.datasetId);
  const alert = d.kind === "alert";
  const set = (patch: Partial<AutomationDraft>) => setD((x) => ({ ...x, ...patch }));
  const setSchedule = (patch: Partial<Schedule>) => setD((x) => ({ ...x, schedule: { ...x.schedule, ...patch } }));
  const setCondition = (patch: Partial<AlertCondition>) => setD((x) => ({ ...x, condition: { ...x.condition, ...patch } }));

  const save = () =>
    start(async () => {
      const res = await saveAutomation({
        id: d.id,
        orgId,
        datasetId: d.datasetId,
        name: d.name,
        kind: d.kind,
        schedule: d.schedule,
        condition: alert ? d.condition : undefined,
        aiSummary: d.aiSummary,
        recipients: d.recipients,
      });
      if (res.error) return setError(res.error);
      onOpenChange(false);
      router.refresh();
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{d.id ? "Edit automation" : "New automation"}</DialogTitle>
          <DialogDescription>Darshak runs it for you and emails the people you pick. Times are India time (IST).</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { kind: "digest" as const, icon: CalendarClockIcon, title: "Scheduled summary", text: "KPIs, what changed and an AI note — daily, weekly or monthly." },
              { kind: "alert" as const, icon: BellRingIcon, title: "Alert", text: "Email only when a number crosses a limit or moves sharply." },
            ].map((o) => (
              <button
                key={o.kind}
                type="button"
                aria-pressed={d.kind === o.kind}
                onClick={() => set({ kind: o.kind, name: report ? `${report.name} — ${o.kind === "alert" ? "alert" : "summary"}` : d.name })}
                className={cn("flex gap-3 rounded-md border p-3 text-left text-sm transition-colors", d.kind === o.kind ? "border-primary bg-accent/40" : "border-border hover:border-primary/40")}
              >
                <o.icon className={cn("mt-0.5 size-4 shrink-0", d.kind === o.kind ? "text-primary" : "text-muted-foreground")} />
                <span>
                  <span className="font-medium text-foreground">{o.title}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{o.text}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FieldBlock label="Report">
              <NativeSelect value={d.datasetId} onChange={(e) => set({ datasetId: e.target.value })}>
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </NativeSelect>
            </FieldBlock>
            <FieldBlock label="Name">
              <Input value={d.name} maxLength={100} onChange={(e) => set({ name: e.target.value })} />
            </FieldBlock>
          </div>

          {alert && (
            <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/30 p-3">
              <p className="text-xs font-medium text-muted-foreground">Send an alert when</p>
              {!report?.hasDate && (
                <p className="rounded bg-[#FFF6E6] px-2 py-1.5 text-xs text-[#8A5700]">This report has no date column, so alerts can&apos;t check a period. Pick another report.</p>
              )}
              <div className="grid gap-2 sm:grid-cols-[110px_1fr_150px]">
                <NativeSelect
                  aria-label="Calculation"
                  value={d.condition.measure.agg}
                  onChange={(e) => setCondition({ measure: { ...d.condition.measure, agg: e.target.value as AlertCondition["measure"]["agg"] } })}
                >
                  <option value="sum">Total</option>
                  <option value="avg">Average</option>
                  <option value="count">Count</option>
                </NativeSelect>
                <NativeSelect
                  aria-label="Number to watch"
                  value={d.condition.measure.field ?? ""}
                  onChange={(e) => setCondition({ measure: { ...d.condition.measure, field: e.target.value || null } })}
                >
                  {d.condition.measure.agg === "count" && <option value="">Rows</option>}
                  {report?.numbers.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </NativeSelect>
                <NativeSelect aria-label="Period" value={d.condition.period} onChange={(e) => setCondition({ period: e.target.value as AlertCondition["period"] })}>
                  <option value="day">today</option>
                  <option value="week">last 7 days</option>
                  <option value="month">this month</option>
                </NativeSelect>
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_160px]">
                <NativeSelect aria-label="Condition" value={d.condition.op} onChange={(e) => setCondition({ op: e.target.value as AlertCondition["op"] })}>
                  <option value="drop_pct">drops by (%) vs the period before</option>
                  <option value="rise_pct">rises by (%) vs the period before</option>
                  <option value="below">goes below</option>
                  <option value="above">goes above</option>
                </NativeSelect>
                <Input
                  type="number"
                  min={0}
                  aria-label="Limit"
                  value={Number.isFinite(d.condition.value) ? d.condition.value : ""}
                  onChange={(e) => setCondition({ value: Number(e.target.value) })}
                />
              </div>
              <p className="text-xs text-muted-foreground">Rule: {describeCondition(d.condition)}.</p>
            </div>
          )}

          <FieldBlock label={alert ? "Check" : "Send"} hint={describeSchedule(d.schedule) + " (IST)"}>
            <div className="grid gap-2 sm:grid-cols-3">
              <NativeSelect aria-label="How often" value={d.schedule.frequency} onChange={(e) => setSchedule({ frequency: e.target.value as Schedule["frequency"], weekday: 1, day: 1 })}>
                <option value="daily">Every day</option>
                <option value="weekly">Every week</option>
                <option value="monthly">Every month</option>
              </NativeSelect>
              {d.schedule.frequency === "weekly" && (
                <NativeSelect aria-label="Day of week" value={d.schedule.weekday ?? 1} onChange={(e) => setSchedule({ weekday: Number(e.target.value) })}>
                  {WEEKDAYS.map((w, i) => (
                    <option key={w} value={i}>
                      on {w}
                    </option>
                  ))}
                </NativeSelect>
              )}
              {d.schedule.frequency === "monthly" && (
                <NativeSelect aria-label="Day of month" value={d.schedule.day ?? 1} onChange={(e) => setSchedule({ day: Number(e.target.value) })}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      on day {n}
                    </option>
                  ))}
                </NativeSelect>
              )}
              <NativeSelect aria-label="Time" value={d.schedule.hour} onChange={(e) => setSchedule({ hour: Number(e.target.value) })}>
                {HOURS.map((h) => (
                  <option key={h.h} value={h.h}>
                    at {h.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </FieldBlock>

          {!alert && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={d.aiSummary} onChange={(e) => set({ aiSummary: e.target.checked })} />
              Start the email with a short AI note on what changed
            </label>
          )}

          <FieldBlock label="Send to" hint="Only people in this workspace. Invite someone from Team to add them here.">
            <div className="flex max-h-40 flex-col divide-y divide-border overflow-y-auto rounded-md border border-border">
              {people.map((p) => (
                <label key={p.email} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--primary)]"
                    checked={d.recipients.includes(p.email)}
                    onChange={() => set({ recipients: d.recipients.includes(p.email) ? d.recipients.filter((r) => r !== p.email) : [...d.recipients, p.email] })}
                  />
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{p.email}</span>
                </label>
              ))}
            </div>
          </FieldBlock>

          {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={pending || !d.datasetId || !d.recipients.length || (alert && !report?.hasDate)}>
            {pending && <Loader2Icon className="animate-spin" />}
            {d.id ? "Save changes" : "Create automation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
