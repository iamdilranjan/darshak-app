import { fmtNum } from "@/lib/datasets/analyze";
import type { ValueFormat } from "@/lib/query/engine";

export const formatFor = (format: ValueFormat) => (v: number) =>
  format === "currency" ? `₹${fmtNum(v)}` : format === "percent" ? `${v.toLocaleString("en-IN", { maximumFractionDigits: 1 })}%` : fmtNum(v);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type DigestKpi = { title: string; value: string; change: number | null; vs: string | null };

// Email layout shared by summaries and alerts: plain tables and inline styles,
// which is what email clients render reliably.
function shell({ preheader, heading, sub, body, url, footer }: { preheader: string; heading: string; sub: string; body: string; url: string; footer: string }) {
  return `<!doctype html><html><body style="margin:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#0a0c0c">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;border:1px solid #e6e8eb">
<tr><td style="padding:20px 24px;border-bottom:1px solid #eef0f2"><span style="display:inline-block;background:#3538CD;color:#fff;font-weight:bold;border-radius:6px;padding:4px 8px;font-size:13px">Darshak</span></td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 4px;font-size:20px;line-height:1.3">${esc(heading)}</h1>
<p style="margin:0 0 20px;color:#6b7280;font-size:13px">${esc(sub)}</p>
${body}
<p style="margin:24px 0 0"><a href="${esc(url)}" style="display:inline-block;background:#3538CD;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:10px 16px;border-radius:6px">Open the report</a></p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #eef0f2;color:#9ca3af;font-size:11px">${esc(footer)}</td></tr>
</table></td></tr></table></body></html>`;
}

export function digestEmail(input: {
  automation: string;
  report: string;
  workspace: string;
  url: string;
  kpis: DigestKpi[];
  insights: { title: string; detail: string }[];
  aiSummary: string | null;
  schedule: string;
}) {
  const kpiRows = input.kpis
    .map((k) => {
      const change =
        k.change === null
          ? ""
          : `<span style="color:${k.change >= 0 ? "#179F14" : "#D81A1A"};font-size:12px;font-weight:bold">${k.change >= 0 ? "▲" : "▼"} ${Math.abs(k.change * 100).toFixed(1)}%</span>${k.vs ? ` <span style="color:#9ca3af;font-size:11px">${esc(k.vs)}</span>` : ""}`;
      return `<tr><td style="padding:10px 0;border-bottom:1px solid #f0f1f3;color:#6b7280;font-size:13px">${esc(k.title)}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #f0f1f3"><div style="font-size:18px;font-weight:bold">${esc(k.value)}</div>${change}</td></tr>`;
    })
    .join("");
  const insights = input.insights
    .map((i) => `<li style="margin:0 0 8px"><strong>${esc(i.title)}</strong><br><span style="color:#6b7280">${esc(i.detail)}</span></li>`)
    .join("");
  const body = [
    input.aiSummary ? `<p style="margin:0 0 16px;padding:12px;background:#EAEDF7;border-radius:6px;font-size:14px;line-height:1.5">${esc(input.aiSummary)}</p>` : "",
    kpiRows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${kpiRows}</table>` : "",
    insights ? `<h2 style="margin:20px 0 8px;font-size:14px">What stands out</h2><ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.45">${insights}</ul>` : "",
  ].join("");
  const subject = `${input.report}: ${input.kpis[0] ? `${input.kpis[0].title} ${input.kpis[0].value}` : "your summary"}`;
  const text = [
    `${input.report} — ${input.workspace}`,
    input.aiSummary ?? "",
    ...input.kpis.map((k) => `${k.title}: ${k.value}${k.change === null ? "" : ` (${k.change >= 0 ? "+" : ""}${(k.change * 100).toFixed(1)}%)`}`),
    ...input.insights.map((i) => `- ${i.title}: ${i.detail}`),
    `Open: ${input.url}`,
  ]
    .filter(Boolean)
    .join("\n");
  return {
    subject,
    text,
    html: shell({
      preheader: subject,
      heading: input.report,
      sub: `${input.workspace} · ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}`,
      body,
      url: input.url,
      footer: `Sent by the "${input.automation}" automation (${input.schedule}). Change or stop it in Darshak → Automations.`,
    }),
  };
}

export function alertEmail(input: { automation: string; report: string; workspace: string; url: string; message: string; condition: string }) {
  const subject = `Alert: ${input.message}`;
  return {
    subject,
    text: `${input.message}\n\nRule: ${input.condition}\nReport: ${input.report} (${input.workspace})\nOpen: ${input.url}`,
    html: shell({
      preheader: input.message,
      heading: input.message,
      sub: `${input.report} · ${input.workspace}`,
      body: `<p style="margin:0;padding:12px;background:#FFF6E6;border-radius:6px;font-size:13px;color:#8A5700">Rule: ${esc(input.condition)}</p>`,
      url: input.url,
      footer: `Sent by the "${input.automation}" alert. Change or stop it in Darshak → Automations.`,
    }),
  };
}
