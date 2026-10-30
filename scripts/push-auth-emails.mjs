// Uploads the branded sign-in emails in supabase/templates to the Supabase project.
//
//   1. Create a personal access token: https://supabase.com/dashboard/account/tokens
//   2. Run:  SUPABASE_ACCESS_TOKEN=sbp_... node scripts/push-auth-emails.mjs
//      (PowerShell:  $env:SUPABASE_ACCESS_TOKEN="sbp_..."; node scripts/push-auth-emails.mjs)
//
// The project is read from NEXT_PUBLIC_SUPABASE_URL in .env.local. Only the email
// subjects and bodies change; SMTP and every other auth setting stay as they are.
import { readFileSync } from "node:fs";

const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error("Set SUPABASE_ACCESS_TOKEN first (see the comment at the top of this file).");
  process.exit(1);
}

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const url = /^NEXT_PUBLIC_SUPABASE_URL=(.+)$/m.exec(env)?.[1]?.trim();
const ref = url && /https:\/\/([a-z0-9]+)\.supabase\.co/.exec(url)?.[1];
if (!ref) {
  console.error("Couldn't find NEXT_PUBLIC_SUPABASE_URL in .env.local.");
  process.exit(1);
}

const read = (name) => readFileSync(new URL(`../supabase/templates/${name}`, import.meta.url), "utf8");

const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
  method: "PATCH",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    mailer_subjects_magic_link: "Your sign-in link for Darshak",
    mailer_templates_magic_link_content: read("magic-link.html"),
    mailer_subjects_confirmation: "Confirm your email for Darshak",
    mailer_templates_confirmation_content: read("confirmation.html"),
  }),
});

if (!res.ok) {
  console.error(`Supabase said ${res.status}: ${(await res.text()).slice(0, 300)}`);
  process.exit(1);
}
console.log(`Done — sign-in emails updated for project ${ref}.`);
