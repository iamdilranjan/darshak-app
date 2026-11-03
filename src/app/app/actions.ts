"use server";

import { randomBytes } from "node:crypto";

import { cookies, headers } from "next/headers";

import { checkGroqKey } from "@/lib/ai/key";
import { WORKSPACE_COOKIE } from "@/lib/auth";
import { encryptSecret } from "@/lib/connectors/crypto";
import { sendInviteEmail } from "@/lib/email/invite";
import { RATE_LIMITED, withinLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

// Workspace admin actions. Each runs as the signed-in user, so RLS and the
// database triggers decide what is allowed; these only validate and translate errors.

type Result = { error?: string };
const fail = (error: unknown, fallback: string): Result => ({
  error: error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : fallback,
});
const ROLES = ["admin", "member", "viewer"] as const;
type Role = (typeof ROLES)[number];

async function user() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Please log in again.");
  return { supabase, user };
}

async function rememberWorkspace(orgId: string) {
  (await cookies()).set(WORKSPACE_COOKIE, orgId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function switchWorkspace(orgId: string): Promise<Result> {
  const { supabase } = await user();
  const { data } = await supabase.from("organizations").select("id").eq("id", orgId).maybeSingle();
  if (!data) return { error: "Workspace not found." };
  await rememberWorkspace(orgId);
  return {};
}

export async function createWorkspace(name: string): Promise<Result> {
  const clean = name.trim().slice(0, 100);
  if (!clean) return { error: "Give the workspace a name." };
  const { supabase } = await user();
  const { data, error } = await supabase.rpc("create_organization", { p_name: clean });
  if (error || !data) return fail(error, "Couldn't create the workspace.");
  await rememberWorkspace(data);
  return {};
}

export async function updateWorkspace(input: { orgId: string; name: string; aiContext: string }): Promise<Result> {
  const name = input.name.trim();
  if (!name || name.length > 100) return { error: "Workspace name must be 1–100 characters." };
  if (input.aiContext.length > 2000) return { error: "Business context can be at most 2,000 characters." };
  const { supabase } = await user();
  const { data, error } = await supabase
    .from("organizations")
    .update({ name, ai_context: input.aiContext.trim() || null })
    .eq("id", input.orgId)
    .select("id");
  if (error) return fail(error, "Couldn't save.");
  if (!data?.length) return { error: "Only owners and admins can change workspace settings." };
  return {};
}

export async function saveAiKey(input: { orgId: string; apiKey: string; model: string }): Promise<Result> {
  const apiKey = input.apiKey.trim();
  const model = input.model.trim().slice(0, 100);
  const { supabase } = await user();
  // Check rights and pace before contacting Groq, so this isn't a free key checker.
  const { data: manager } = await supabase.rpc("has_org_role", { p_org_id: input.orgId, p_roles: ["owner", "admin"] });
  if (!manager) return { error: "Only owners and admins can change the AI key." };
  if (!(await withinLimit(supabase, "aiKey"))) return { error: RATE_LIMITED };
  const problem = await checkGroqKey(apiKey);
  if (problem) return { error: problem };
  let encrypted: string;
  try {
    encrypted = encryptSecret(apiKey);
  } catch (e) {
    return fail(e, "Couldn't encrypt the key.");
  }
  const { error } = await supabase.from("org_ai_settings").upsert({
    org_id: input.orgId,
    groq_key_encrypted: encrypted,
    key_hint: apiKey.slice(-4),
    model: model || null,
    updated_at: new Date().toISOString(),
  });
  if (error) return fail(error.code === "42501" ? { message: "Only owners and admins can change the AI key." } : error, "Couldn't save the key.");
  return {};
}

export async function removeAiKey(orgId: string): Promise<Result> {
  const { supabase } = await user();
  const { error } = await supabase.from("org_ai_settings").delete().eq("org_id", orgId);
  return error ? fail(error, "Couldn't remove the key.") : {};
}

export async function inviteMember(input: {
  orgId: string;
  email: string;
  role: Role;
}): Promise<Result & { token?: string; emailed?: boolean; emailNote?: string }> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!ROLES.includes(input.role)) return { error: "Choose a role." };
  const { supabase, user: me } = await user();
  if (!(await withinLimit(supabase, "invite"))) return { error: "You've sent a lot of invites today. Try again tomorrow." };
  // A fresh invite to the same email replaces the old link.
  await supabase.from("invites").delete().eq("org_id", input.orgId).eq("email", email);
  const { data, error } = await supabase
    .from("invites")
    .insert({ org_id: input.orgId, email, role: input.role })
    .select("token")
    .single();
  if (error || !data) {
    return fail(error?.code === "42501" ? { message: "Only owners and admins can invite people." } : error, "Couldn't create the invite.");
  }
  // Email them a link that signs them in and opens the invite.
  const [{ data: org }, { data: profile }, h] = await Promise.all([
    supabase.from("organizations").select("name").eq("id", input.orgId).single(),
    supabase.from("profiles").select("full_name, email").eq("id", me.id).single(),
    headers(),
  ]);
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || h.get("origin") || "http://localhost:3000";
  const mail = await sendInviteEmail({
    email,
    token: data.token,
    orgName: org?.name ?? "a workspace",
    inviter: profile?.full_name || profile?.email || "A teammate",
    role: input.role,
    origin,
  });
  return { token: data.token, emailed: mail.sent, emailNote: mail.note };
}

export async function revokeInvite(id: string): Promise<Result> {
  const { supabase } = await user();
  const { error } = await supabase.from("invites").delete().eq("id", id);
  return error ? fail(error, "Couldn't cancel the invite.") : {};
}

export async function changeRole(input: { orgId: string; userId: string; role: Role }): Promise<Result> {
  if (!ROLES.includes(input.role)) return { error: "Choose a role." };
  const { supabase } = await user();
  const { data, error } = await supabase
    .from("members")
    .update({ role: input.role })
    .eq("org_id", input.orgId)
    .eq("user_id", input.userId)
    .select("user_id");
  if (error) return fail(error, "Couldn't change the role.");
  if (!data?.length) return { error: "Only owners and admins can change roles, and the owner's role can't change." };
  return {};
}

export async function removeMember(input: { orgId: string; userId: string }): Promise<Result> {
  const { supabase } = await user();
  const { data, error } = await supabase
    .from("members")
    .delete()
    .eq("org_id", input.orgId)
    .eq("user_id", input.userId)
    .select("user_id");
  if (error) return fail(error, "Couldn't remove this person.");
  if (!data?.length) return { error: "You can't remove this person." };
  return {};
}

export async function acceptInvite(token: string): Promise<Result> {
  const { supabase } = await user();
  const { data, error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error || !data) return fail(error, "Couldn't accept the invite.");
  await rememberWorkspace(data);
  return {};
}

export async function deleteConnection(id: string): Promise<Result> {
  const { supabase } = await user();
  const { data, error } = await supabase.from("connections").delete().eq("id", id).select("id");
  if (error) return fail(error, "Couldn't delete the connection.");
  if (!data?.length) return { error: "Only owners, admins or the person who added it can delete this connection." };
  return {};
}

export async function revokeShare(id: string): Promise<Result> {
  const { supabase } = await user();
  const { error } = await supabase.from("report_shares").delete().eq("id", id);
  return error ? fail(error, "Couldn't turn off the link.") : {};
}

export async function deleteAppConnection(id: string): Promise<Result> {
  const { supabase } = await user();
  const { data, error } = await supabase.from("app_connections").delete().eq("id", id).select("id");
  if (error) return fail(error, "Couldn't disconnect the app.");
  if (!data?.length) return { error: "Only owners, admins or the person who connected it can remove it." };
  return {};
}

// Gives a report a secret email address (or removes it). Files emailed there by
// editors replace the report's data.
export async function setEmailUpdates(datasetId: string, enabled: boolean): Promise<Result & { token?: string | null }> {
  const { supabase } = await user();
  const token = enabled ? randomBytes(12).toString("hex") : null;
  const { data, error } = await supabase.from("datasets").update({ inbound_token: token }).eq("id", datasetId).select("id");
  if (error) return fail(error, "Couldn't change email updates.");
  if (!data?.length) return { error: "Viewers can't change this report." };
  return { token };
}
