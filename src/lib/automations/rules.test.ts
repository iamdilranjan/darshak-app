import { describe, expect, it } from "vitest";

import { alertWindows, checkAlert, cleanSchedule, describeSchedule, nextRun } from "@/lib/automations/rules";

// 29 Oct 2026, 10:00 IST = 04:30 UTC (a Thursday)
const now = new Date("2026-10-29T04:30:00Z");
const fmt = (v: number) => v.toLocaleString("en-IN");

describe("nextRun (IST)", () => {
  it("runs later today, or tomorrow once the hour has passed", () => {
    expect(nextRun({ frequency: "daily", hour: 18 }, now).toISOString()).toBe("2026-10-29T12:30:00.000Z");
    expect(nextRun({ frequency: "daily", hour: 9 }, now).toISOString()).toBe("2026-10-30T03:30:00.000Z");
  });

  it("picks the next weekday", () => {
    // Monday 9 AM IST → 2 Nov 2026
    expect(nextRun({ frequency: "weekly", hour: 9, weekday: 1 }, now).toISOString()).toBe("2026-11-02T03:30:00.000Z");
    // Thursday 9 AM already passed today → next Thursday
    expect(nextRun({ frequency: "weekly", hour: 9, weekday: 4 }, now).toISOString()).toBe("2026-11-05T03:30:00.000Z");
  });

  it("runs monthly on the chosen day", () => {
    expect(nextRun({ frequency: "monthly", hour: 9, day: 1 }, now).toISOString()).toBe("2026-11-01T03:30:00.000Z");
    expect(nextRun({ frequency: "monthly", hour: 9, day: 28 }, now).toISOString()).toBe("2026-11-28T03:30:00.000Z");
  });

  it("cleans and describes schedules", () => {
    expect(cleanSchedule({ frequency: "weekly", hour: 30, weekday: 9 })).toEqual({ frequency: "weekly", hour: 23, weekday: 6 });
    expect(describeSchedule({ frequency: "monthly", hour: 9, day: 2 })).toBe("On the 2nd of every month at 9:00 AM");
  });
});

describe("alerts", () => {
  it("compares today with yesterday in IST", () => {
    expect(alertWindows("day", now)).toEqual({
      current: { from: "2026-10-29", to: "2026-10-29" },
      previous: { from: "2026-10-28", to: "2026-10-28" },
    });
  });

  it("fires on limits and percentage moves", () => {
    const base = { measure: { field: "Revenue", agg: "sum" as const }, period: "day" as const };
    expect(checkAlert({ ...base, op: "below", value: 1000 }, 500, null, fmt)).toContain("below");
    expect(checkAlert({ ...base, op: "below", value: 1000 }, 1500, null, fmt)).toBeNull();
    expect(checkAlert({ ...base, op: "drop_pct", value: 20 }, 70, 100, fmt)).toContain("fell 30.0%");
    expect(checkAlert({ ...base, op: "drop_pct", value: 20 }, 90, 100, fmt)).toBeNull();
    expect(checkAlert({ ...base, op: "rise_pct", value: 10 }, 120, 100, fmt)).toContain("rose 20.0%");
  });
});
