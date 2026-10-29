import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { DEFAULT_MODEL } from "@/lib/ai/groq";
import { decryptSecret } from "@/lib/connectors/crypto";
import type { Database } from "@/lib/supabase/database.types";

export type AiConfig = { apiKey: string; model: string; own: boolean };

// The workspace's own Groq key wins; otherwise the platform key from the server environment.
export async function getAiConfig(supabase: SupabaseClient<Database>, orgId: string): Promise<AiConfig | null> {
  const { data } = await supabase.from("org_ai_settings").select("groq_key_encrypted, model").eq("org_id", orgId).maybeSingle();
  if (data?.groq_key_encrypted) {
    try {
      return { apiKey: decryptSecret(data.groq_key_encrypted), model: data.model || DEFAULT_MODEL, own: true };
    } catch {
      // Unreadable (e.g. the server key changed) — fall back to the platform key.
    }
  }
  const platform = process.env.GROQ_API_KEY;
  return platform ? { apiKey: platform, model: process.env.GROQ_MODEL || DEFAULT_MODEL, own: false } : null;
}

// Checks a key against Groq before saving it.
export async function checkGroqKey(apiKey: string): Promise<string | null> {
  if (!/^gsk_[A-Za-z0-9]{20,}$/.test(apiKey)) return "That doesn't look like a Groq key. It starts with gsk_.";
  const res = await fetch("https://api.groq.com/openai/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res) return "Couldn't reach Groq. Try again in a moment.";
  if (res.status === 401) return "Groq says this key is invalid.";
  if (!res.ok) return `Groq returned an error (${res.status}).`;
  return null;
}
