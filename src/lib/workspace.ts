import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export type DayCount = { day: string; count: number };

export type WorkspaceStats = {
  reports: number;
  rows: number;
  live: number;
  connections: number;
  members: number;
  invites: number;
  shares: number;
  charts: number;
  chats: number;
  aiToday: number;
  aiMonth: number;
  aiByDay: DayCount[];
  reportsByDay: DayCount[];
};

// One database call with every count the overview, sidebar and plan pages show.
export const getWorkspaceStats = cache(async (orgId: string): Promise<WorkspaceStats> => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("workspace_stats", { p_org_id: orgId });
  const s = (data ?? {}) as Record<string, unknown>;
  const n = (k: string) => Number(s[k] ?? 0);
  const days = (k: string) => ((s[k] as DayCount[] | null) ?? []).map((d) => ({ day: d.day, count: Number(d.count) }));
  return {
    reports: n("reports"),
    rows: n("rows"),
    live: n("live"),
    connections: n("connections"),
    members: n("members"),
    invites: n("invites"),
    shares: n("shares"),
    charts: n("charts"),
    chats: n("chats"),
    aiToday: n("ai_today"),
    aiMonth: n("ai_month"),
    aiByDay: days("ai_by_day"),
    reportsByDay: days("reports_by_day"),
  };
});

export type TeamMember = {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "owner" | "admin" | "member" | "viewer";
  joinedAt: string;
};

export const getTeam = cache(async (orgId: string): Promise<TeamMember[]> => {
  const supabase = await createClient();
  const { data: members } = await supabase.from("members").select("user_id, role, created_at").eq("org_id", orgId).order("created_at");
  if (!members?.length) return [];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url")
    .in(
      "id",
      members.map((m) => m.user_id),
    );
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return members.map((m) => {
    const p = byId.get(m.user_id);
    const email = p?.email ?? "";
    return {
      userId: m.user_id,
      name: p?.full_name || email.split("@")[0] || "Member",
      email,
      avatarUrl: p?.avatar_url ?? null,
      role: m.role,
      joinedAt: m.created_at,
    };
  });
});
