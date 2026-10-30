"use client";

import { BellRingIcon, CalendarClockIcon, Loader2Icon, PencilIcon, PlusIcon, SendIcon, Trash2Icon, WorkflowIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteAutomation, setAutomationEnabled, testAutomation } from "@/app/app/automations/actions";
import { ActionButton } from "@/components/app/action-button";
import { EmptyState } from "@/components/app/page-header";
import { AutomationDialog, emptyDraft, type AutomationDraft, type Person, type ReportChoice } from "@/components/automations/automation-dialog";
import { Button } from "@/components/ui/button";
import { describeCondition, describeSchedule, type AlertCondition, type Schedule } from "@/lib/automations/rules";
import { cn } from "@/lib/utils";

export type AutomationItem = AutomationDraft & {
  id: string;
  reportName: string;
  enabled: boolean;
  nextRunAt: string;
  lastRunAt: string | null;
  lastStatus: string | null;
  mine: boolean;
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function AutomationsBoard({
  orgId,
  reports,
  people,
  me,
  items,
  canEdit,
  canManage,
  startWith,
}: {
  orgId: string;
  reports: ReportChoice[];
  people: Person[];
  me: string;
  items: AutomationItem[];
  canEdit: boolean;
  canManage: boolean;
  startWith?: string;
}) {
  const [draft, setDraft] = useState<AutomationDraft | null>(() => (startWith && canEdit && reports.length ? emptyDraft(reports, me, startWith) : null));

  const templates: { title: string; text: string; icon: typeof BellRingIcon; make: () => AutomationDraft }[] = [
    {
      title: "Daily summary at 9 AM",
      text: "Yesterday's KPIs and what changed, every morning.",
      icon: CalendarClockIcon,
      make: () => emptyDraft(reports, me),
    },
    {
      title: "Weekly review on Monday",
      text: "Last week at a glance with an AI note.",
      icon: CalendarClockIcon,
      make: () => ({ ...emptyDraft(reports, me), name: `${reports[0]?.name ?? "Report"} — weekly review`, schedule: { frequency: "weekly", hour: 9, weekday: 1 } }),
    },
    {
      title: "Alert if sales drop 20%",
      text: "Checks daily; emails only when it happens.",
      icon: BellRingIcon,
      make: () => ({ ...emptyDraft(reports, me), kind: "alert", name: `${reports[0]?.name ?? "Report"} — drop alert`, schedule: { frequency: "daily", hour: 20 } }),
    },
  ];

  return (
    <>
      {canEdit && reports.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Start from a template</h2>
            <Button onClick={() => setDraft(emptyDraft(reports, me))}>
              <PlusIcon />
              New automation
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {templates.map((t) => (
              <button
                key={t.title}
                type="button"
                onClick={() => setDraft(t.make())}
                className="flex gap-3 rounded-md border border-border bg-card p-3 text-left shadow-card transition-colors hover:border-primary/40"
              >
                <t.icon className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  <span className="text-sm font-medium text-foreground">{t.title}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{t.text}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-foreground">Your automations ({items.length})</h2>
        {items.length === 0 ? (
          <EmptyState
            icon={WorkflowIcon}
            title={reports.length ? "Nothing automated yet" : "Add a report first"}
            text={
              reports.length
                ? "Get a report summary in your inbox every morning, or an alert the moment sales drop."
                : "Automations send a report's summary or alerts. Add data to create your first report."
            }
            action={!reports.length ? <Button render={<Link href="/app/reports" />}>Go to Reports</Button> : undefined}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((a) => (
              <AutomationRow key={a.id} a={a} canChange={canEdit && (a.mine || canManage)} onEdit={() => setDraft(a)} />
            ))}
          </ul>
        )}
      </section>

      {draft && (
        <AutomationDialog
          key={draft.id ?? "new"}
          open
          onOpenChange={(o) => !o && setDraft(null)}
          orgId={orgId}
          reports={reports}
          people={people}
          initial={draft}
        />
      )}
    </>
  );
}

function AutomationRow({ a, canChange, onEdit }: { a: AutomationItem; canChange: boolean; onEdit: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const alert = a.kind === "alert";

  const toggle = () =>
    start(async () => {
      await setAutomationEnabled(a.id, !a.enabled);
      router.refresh();
    });
  const test = () =>
    start(async () => {
      const res = await testAutomation(a.id);
      setNote(res.error ? { ok: false, text: res.error } : { ok: true, text: res.message ?? "Sent." });
      router.refresh();
    });

  return (
    <li className={cn("flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card", !a.enabled && "opacity-70")}>
      <div className="flex flex-wrap items-start gap-3">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md border", alert ? "border-[#C77D00]/20 bg-[#FFF7E8] text-[#A86A00]" : "border-border bg-[#F8FAFC] text-[#334155] dark:bg-muted dark:text-foreground")}>
          {alert ? <BellRingIcon className="size-4" /> : <CalendarClockIcon className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{a.name}</p>
          <p className="text-xs text-muted-foreground">
            {a.reportName} · {alert ? `Alert: ${describeCondition(a.condition as AlertCondition)} · checked ${describeSchedule(a.schedule as Schedule).toLowerCase()}` : describeSchedule(a.schedule as Schedule)} ·{" "}
            {a.recipients.length} {a.recipients.length === 1 ? "person" : "people"}
          </p>
        </div>
        {canChange && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              role="switch"
              aria-checked={a.enabled}
              aria-label={a.enabled ? "Pause" : "Turn on"}
              onClick={toggle}
              disabled={pending}
              className={cn("relative h-5 w-9 rounded-full transition-colors", a.enabled ? "bg-primary" : "bg-muted-foreground/30")}
            >
              <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-[left]", a.enabled ? "left-[18px]" : "left-0.5")} />
            </button>
            <Button variant="ghost" size="sm" onClick={test} disabled={pending} title="Send it now as a test">
              {pending ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
              Send test
            </Button>
            <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Edit">
              <PencilIcon />
            </Button>
            <ActionButton
              variant="ghost"
              size="icon"
              run={() => deleteAutomation(a.id)}
              confirm={{ title: `Delete “${a.name}”?`, text: "It stops sending. Past runs are removed too.", action: "Delete" }}
            >
              <Trash2Icon />
              <span className="sr-only">Delete</span>
            </ActionButton>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
        <span>{a.enabled ? `Next: ${when(a.nextRunAt)}` : "Paused"}</span>
        {a.lastRunAt && (
          <span>
            Last: {when(a.lastRunAt)} — {a.lastStatus}
          </span>
        )}
        {note && <span className={note.ok ? "text-[#157F12]" : "text-destructive"}>{note.text}</span>}
      </div>
    </li>
  );
}
