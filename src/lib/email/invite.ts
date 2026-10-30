import "server-only";

import { emailConfigured, sendEmail } from "@/lib/email/send";
import { roleLabel } from "@/lib/invite-roles";
import { createAdminClient } from "@/lib/supabase/admin";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// A link that signs the invited person in and opens the invite. Falls back to the plain
// invite link (they sign in on the next page) when the service key isn't set.
async function signInLink(email: string, next: string, origin: string) {
  if (!process.env.SUPABASE_SECRET_KEY) return `${origin}${next}`;
  const admin = createAdminClient();
  let res = await admin.auth.admin.generateLink({ type: "invite", email });
  if (res.error) res = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const props = res.data?.properties;
  if (res.error || !props?.hashed_token) return `${origin}${next}`;
  const q = new URLSearchParams({ token_hash: props.hashed_token, type: props.verification_type, next });
  return `${origin}/auth/confirm?${q}`;
}

export async function sendInviteEmail(input: {
  email: string;
  token: string;
  orgName: string;
  inviter: string;
  role: string;
  origin: string;
}): Promise<{ sent: boolean; note?: string }> {
  if (!emailConfigured()) return { sent: false, note: "Email isn't set up yet, so send them the link yourself." };
  const link = await signInLink(input.email, `/invite/${input.token}`, input.origin).catch(() => `${input.origin}/invite/${input.token}`);
  const org = esc(input.orgName);
  const who = esc(input.inviter);
  const role = roleLabel(input.role);
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#ffffff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:40px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0f172a">
<tr><td style="padding-bottom:32px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:24px;height:24px;background:#0f172a;border-radius:6px;color:#ffffff;font-weight:700;font-size:13px;text-align:center;line-height:24px">d</td>
<td style="padding-left:8px;font-size:15px;font-weight:600;color:#0f172a">darshak</td></tr></table></td></tr>
<tr><td>
<h1 style="margin:0 0 16px;font-size:20px;font-weight:600;line-height:1.4">Join ${org} on Darshak</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155">${who} invited you to the <b>${org}</b> workspace as ${role}. Click below to sign in and join. No password needed.</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:6px;background:#3538cd">
<a href="${link}" style="display:inline-block;padding:10px 18px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:6px">Accept invite</a>
</td></tr></table>
<p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#64748b">The invite works for 7 days. If you weren't expecting it, you can ignore this email.</p>
</td></tr>
<tr><td style="padding-top:32px"><hr style="border:none;border-top:1px solid #e2e8f0;margin:0 0 16px" />
<p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8">Trouble with the button? Open this link:<br /><a href="${link}" style="color:#64748b;word-break:break-all">${link}</a></p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `${input.inviter} invited you to the ${input.orgName} workspace on Darshak as ${role}.\n\nSign in and join: ${link}\n\nThe invite works for 7 days.`;
  try {
    await sendEmail({ to: [input.email], subject: `${input.inviter} invited you to ${input.orgName} on Darshak`, html, text });
    return { sent: true };
  } catch (e) {
    return { sent: false, note: e instanceof Error ? e.message : "Couldn't send the email." };
  }
}
