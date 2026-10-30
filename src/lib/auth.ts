import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import type { PlanId } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";

export const WORKSPACE_COOKIE = "darshak-workspace";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
};

export type Workspace = {
  id: string;
  name: string;
  role: "owner" | "admin" | "member" | "viewer";
  plan: PlanId;
};

// Deduped per request, so layout and page can both call it.
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", user.id)
    .single();

  const email = user.email ?? "";
  return {
    id: user.id,
    email,
    name: profile?.full_name || email.split("@")[0],
    avatarUrl: profile?.avatar_url ?? null,
  };
});

// The workspace the user is working in: the one picked in the switcher (cookie), else their first.
// Someone in no workspace (invited but not joined yet, or removed) goes to /welcome.
export const getCurrentWorkspace = cache(async (): Promise<Workspace> => {
  const [workspaces, jar] = await Promise.all([getWorkspaces(), cookies()]);
  const picked = jar.get(WORKSPACE_COOKIE)?.value;
  const workspace = workspaces.find((w) => w.id === picked) ?? workspaces[0];
  if (!workspace) redirect("/welcome");
  return workspace;
});

export const getWorkspaces = cache(async (): Promise<Workspace[]> => {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("members")
    .select("role, organizations (id, name, plan)")
    .eq("user_id", user.id)
    .order("created_at");

  return (data ?? []).flatMap((m) =>
    m.organizations
      ? [{ id: m.organizations.id, name: m.organizations.name, role: m.role, plan: m.organizations.plan as PlanId }]
      : [],
  );
});

// Owners and admins run the workspace (team, settings, AI key).
export const isManager = (role: Workspace["role"]) => role === "owner" || role === "admin";
// Everyone except viewers can add data and edit reports.
export const canEdit = (role: Workspace["role"]) => role !== "viewer";
