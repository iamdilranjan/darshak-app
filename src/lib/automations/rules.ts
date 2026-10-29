import type { Aggregation } from "@/lib/query/engine";

// Automations run in India time (IST = UTC+5:30, no daylight saving).
const IST_MS = (5 * 60 + 30) * 60_000;

export type Schedule = { frequency: "daily" | "weekly" | "monthly"; hour: number; weekday?: number; day?: number };
export type AlertPeriod = "day" | "week" | "month";
export type AlertOp = "below" | "above" | "drop_pct" | "rise_pct";
export type AlertCondition = { measure: { field: string | null; agg: Aggregation }; period: AlertPeriod; op: AlertOp; value: number };
export type AutomationKind = "digest" | "alert";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function cleanSchedule(raw: unknown): Schedule {
  const r = (raw ?? {}) as Record<string, unknown>;
  const frequency = r.frequency === "weekly" || r.frequency === "monthly" ? r.frequency : "daily";
  const hour = Math.min(23, Math.max(0, Math.round(Number(r.hour ?? 9)) || 0));
  const out: Schedule = { frequency, hour };
  if (frequency === "weekly") out.weekday = Math.min(6, Math.max(0, Math.round(Number(r.weekday ?? 1)) || 0));
  if (frequency === "monthly") out.day = Math.min(28, Math.max(1, Math.round(Number(r.day ?? 1)) || 1));
  return out;
}

// The first run time strictly after `from`, as a UTC Date.
export function nextRun(schedule: Schedule, from: Date): Date {
  // Work in "IST wall clock" by shifting, then shift back.
  const ist = new Date(from.getTime() + IST_MS);
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth();
  const d = ist.getUTCDate();
  const at = (yy: number, mm: number, dd: number) => new Date(Date.UTC(yy, mm, dd, schedule.hour) - IST_MS);

  if (schedule.frequency === "daily") {
    const today = at(y, m, d);
    return today > from ? today : at(y, m, d + 1);
  }
  if (schedule.frequency === "weekly") {
    const wd = schedule.weekday ?? 1;
    const ahead = (wd - ist.getUTCDay() + 7) % 7;
    const candidate = at(y, m, d + ahead);
    return candidate > from ? candidate : at(y, m, d + ahead + 7);
  }
  const day = schedule.day ?? 1;
  const thisMonth = at(y, m, day);
  return thisMonth > from ? thisMonth : at(y, m + 1, day);
}

export function describeSchedule(s: Schedule): string {
  const time = `${((s.hour + 11) % 12) + 1}:00 ${s.hour < 12 ? "AM" : "PM"}`;
  if (s.frequency === "daily") return `Every day at ${time}`;
  if (s.frequency === "weekly") return `Every ${WEEKDAYS[s.weekday ?? 1]} at ${time}`;
  const n = s.day ?? 1;
  const suffix = n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
  return `On the ${n}${suffix} of every month at ${time}`;
}

// The two windows an alert compares, as YYYY-MM-DD bounds in IST: the latest
// complete-or-current period and the one before it.
export function alertWindows(period: AlertPeriod, now: Date) {
  const ist = new Date(now.getTime() + IST_MS);
  const day = (dt: Date) => dt.toISOString().slice(0, 10);
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth();
  const d = ist.getUTCDate();
  if (period === "day") {
    return {
      current: { from: day(new Date(Date.UTC(y, m, d))), to: day(new Date(Date.UTC(y, m, d))) },
      previous: { from: day(new Date(Date.UTC(y, m, d - 1))), to: day(new Date(Date.UTC(y, m, d - 1))) },
    };
  }
  if (period === "week") {
    return {
      current: { from: day(new Date(Date.UTC(y, m, d - 6))), to: day(new Date(Date.UTC(y, m, d))) },
      previous: { from: day(new Date(Date.UTC(y, m, d - 13))), to: day(new Date(Date.UTC(y, m, d - 7))) },
    };
  }
  return {
    current: { from: day(new Date(Date.UTC(y, m, 1))), to: day(new Date(Date.UTC(y, m, d))) },
    previous: { from: day(new Date(Date.UTC(y, m - 1, 1))), to: day(new Date(Date.UTC(y, m - 1, Math.min(d, 28)))) },
  };
}

// Does the alert fire? Returns the human sentence for the email, or null.
export function checkAlert(c: AlertCondition, current: number | null, previous: number | null, fmt: (v: number) => string): string | null {
  if (current === null) return null;
  const what = c.measure.field ?? "Rows";
  switch (c.op) {
    case "below":
      return current < c.value ? `${what} is ${fmt(current)}, below your limit of ${fmt(c.value)}.` : null;
    case "above":
      return current > c.value ? `${what} is ${fmt(current)}, above your limit of ${fmt(c.value)}.` : null;
    case "drop_pct":
    case "rise_pct": {
      if (!previous) return null;
      const pct = ((current - previous) / Math.abs(previous)) * 100;
      if (c.op === "drop_pct" && pct <= -c.value) return `${what} fell ${Math.abs(pct).toFixed(1)}% (${fmt(previous)} → ${fmt(current)}).`;
      if (c.op === "rise_pct" && pct >= c.value) return `${what} rose ${pct.toFixed(1)}% (${fmt(previous)} → ${fmt(current)}).`;
      return null;
    }
  }
}

export function describeCondition(c: AlertCondition): string {
  const label: Record<string, string> = { sum: "Total", avg: "Average", count: "Count of", min: "Lowest", max: "Highest", distinct: "Distinct" };
  const what = c.measure.agg === "count" && !c.measure.field ? "Number of rows" : `${label[c.measure.agg] ?? c.measure.agg} ${c.measure.field}`;
  const when = c.period === "day" ? "today" : c.period === "week" ? "in the last 7 days" : "this month";
  switch (c.op) {
    case "below":
      return `${what} ${when} goes below ${c.value.toLocaleString("en-IN")}`;
    case "above":
      return `${what} ${when} goes above ${c.value.toLocaleString("en-IN")}`;
    case "drop_pct":
      return `${what} ${when} drops ${c.value}% or more vs the period before`;
    case "rise_pct":
      return `${what} ${when} rises ${c.value}% or more vs the period before`;
  }
}

export function cleanCondition(raw: unknown): AlertCondition {
  const r = (raw ?? {}) as Record<string, unknown>;
  const m = (r.measure ?? {}) as Record<string, unknown>;
  const agg = (["sum", "avg", "count", "min", "max", "distinct"] as const).find((a) => a === m.agg) ?? "sum";
  const field = typeof m.field === "string" && m.field ? m.field.slice(0, 200) : null;
  if (!field && agg !== "count") throw new Error("Choose the number to watch.");
  const period = r.period === "week" || r.period === "month" ? r.period : "day";
  const op = (["below", "above", "drop_pct", "rise_pct"] as const).find((o) => o === r.op) ?? "below";
  const value = Number(r.value);
  if (!Number.isFinite(value) || value < 0) throw new Error("Enter a number for the limit.");
  return { measure: { field, agg }, period, op, value };
}
