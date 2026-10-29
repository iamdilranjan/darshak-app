import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { PLANS, planOf } from "@/lib/plans";

// The database enforces limits (public.plan_limit); the UI shows them from PLANS.
// This keeps the two from drifting apart.
describe("plan limits", () => {
  const sql = readFileSync("supabase/migrations/20261029090000_workspace_admin.sql", "utf8");
  const limitsFor = (what: string) => {
    const line = sql.split("\n").find((l) => l.includes(`when '${what}' then`))!;
    const byPlan = Object.fromEntries([...line.matchAll(/when '(pro|business)' then (\d+)/g)].map((m) => [m[1], Number(m[2])]));
    return { pro: byPlan.pro, business: byPlan.business, free: Number(/else (\d+)/.exec(line)![1]) };
  };

  it.each([
    ["reports", "reports"],
    ["members", "members"],
    ["ai_daily", "aiDaily"],
  ] as const)("%s matches the database", (sqlName, key) => {
    const db = limitsFor(sqlName);
    expect(db).toEqual({ free: PLANS.free.limits[key], pro: PLANS.pro.limits[key], business: PLANS.business.limits[key] });
  });

  it("falls back to Free for unknown plans", () => {
    expect(planOf("gold").id).toBe("free");
    expect(planOf(null).id).toBe("free");
    expect(planOf("pro").id).toBe("pro");
  });
});
