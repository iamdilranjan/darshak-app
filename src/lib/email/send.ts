import "server-only";

// Sends email through Resend (https://resend.com). Needs RESEND_API_KEY and a
// sender on a domain verified in Resend (RESEND_FROM, e.g. "Darshak <reports@yourdomain.com>").
// Without a verified domain Resend only delivers to the account owner's own address.
export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail({ to, subject, html, text }: { to: string[]; subject: string; html: string; text: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Email isn't set up yet (missing RESEND_API_KEY).");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.RESEND_FROM || "Darshak <onboarding@resend.dev>", to, subject, html, text }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (!res) throw new Error("Couldn't reach the email service.");
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(`Email failed: ${body.message ?? res.status}`);
  }
}
