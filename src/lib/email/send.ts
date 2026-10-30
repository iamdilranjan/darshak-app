import "server-only";

import nodemailer from "nodemailer";

// Sends email through your own mailbox over SMTP (e.g. Gmail with an app password),
// or through Resend (https://resend.com) when SMTP isn't set.
//
//   SMTP:   SMTP_HOST, SMTP_PORT (465 or 587), SMTP_USER, SMTP_PASS, optional SMTP_FROM
//   Resend: RESEND_API_KEY, and RESEND_FROM on a domain verified in Resend
const smtpReady = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

export function emailConfigured() {
  return smtpReady() || Boolean(process.env.RESEND_API_KEY);
}

type Email = { to: string[]; subject: string; html: string; text: string };

async function viaSmtp({ to, subject, html, text }: Email) {
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 15_000,
  });
  const from = process.env.SMTP_FROM || `Darshak <${process.env.SMTP_USER}>`;
  await transport.sendMail({ from, to, subject, html, text }).catch((e: Error) => {
    throw new Error(`Email failed: ${e.message}`);
  });
}

async function viaResend({ to, subject, html, text }: Email) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.RESEND_FROM || "Darshak <onboarding@resend.dev>", to, subject, html, text }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (!res) throw new Error("Couldn't reach the email service.");
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(`Email failed: ${body.message ?? res.status}`);
  }
}

export async function sendEmail(email: Email) {
  if (smtpReady()) return viaSmtp(email);
  if (process.env.RESEND_API_KEY) return viaResend(email);
  throw new Error("Email isn't set up yet (add SMTP or Resend settings).");
}
