
import { saveCsvDataset } from "@/lib/connectors/ingest";
import { toCsv, type DataSource } from "@/lib/connectors/rules";
import { parseFile, type ColumnInfo } from "@/lib/datasets/parse";
import { senderVerified } from "@/lib/email/sender-auth";
import { sameSecret } from "@/lib/secret-compare";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

const MAX_BYTES = 25 * 1024 * 1024;
const FILE_TYPES = /\.(csv|xlsx|xls|json)$/i;

type Attachment = { Name?: string; Content?: string; ContentLength?: number };
type InboundEmail = {
  FromFull?: { Email?: string };
  From?: string;
  ToFull?: { Email?: string }[];
  To?: string;
  Attachments?: Attachment[];
  Headers?: { Name?: string; Value?: string }[];
};

// The inbound-email provider (Postmark's JSON format) calls this for every email sent
// to <token>@INBOUND_EMAIL_DOMAIN. Protected by INBOUND_SECRET as the basic-auth
// password. Always answers 200 so the provider doesn't retry rejected mail.
export async function POST(request: Request) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const email = (await request.json().catch(() => null)) as InboundEmail | null;
  if (!email) return Response.json({ ok: false, reason: "Not JSON." });

  const recipients = [...(email.ToFull ?? []).map((t) => t.Email ?? ""), ...(email.To ?? "").split(",")];
  const token = recipients.map((r) => /([a-f0-9]{24})@/i.exec(r)?.[1]?.toLowerCase()).find(Boolean);
  if (!token) return Response.json({ ok: false, reason: "No report address." });

  const supabase = createAdminClient();
  const { data: ds } = await supabase
    .from("datasets")
    .select("id, org_id, name, file_path, columns, source")
    .eq("inbound_token", token)
    .maybeSingle();
  if (!ds) return Response.json({ ok: false, reason: "Unknown address." });

  // Only people in the workspace can update it by email.
  const sender = (email.FromFull?.Email ?? /<([^>]+)>/.exec(email.From ?? "")?.[1] ?? email.From ?? "").trim().toLowerCase();
  const { data: members } = await supabase.from("members").select("user_id, role").eq("org_id", ds.org_id);
  const editors = (members ?? []).filter((m) => m.role !== "viewer").map((m) => m.user_id);
  const { data: people } = editors.length ? await supabase.from("profiles").select("email").in("id", editors) : { data: [] };
  if (!sender || !(people ?? []).some((p) => p.email.toLowerCase() === sender)) {
    return Response.json({ ok: false, reason: "Sender is not an editor in this workspace." });
  }
  // The From header is easy to fake; the sender's domain must have passed SPF, DKIM or DMARC.
  if (!senderVerified(sender, email.Headers)) {
    return Response.json({ ok: false, reason: "Couldn't verify the sender (SPF/DKIM/DMARC)." });
  }

  const file = (email.Attachments ?? []).find((a) => a.Name && FILE_TYPES.test(a.Name) && a.Content);
  if (!file) return Response.json({ ok: false, reason: "No CSV, Excel or JSON attachment." });
  const bytes = Buffer.from(file.Content!, "base64");
  if (bytes.length > MAX_BYTES) return Response.json({ ok: false, reason: "Attachment over 25 MB." });

  try {
    const parsed = await parseFile(new File([bytes], file.Name!));
    const csv = toCsv(parsed.columns.map((c) => c.name), parsed.rows);
    await saveCsvDataset(supabase, {
      orgId: ds.org_id,
      name: ds.name,
      csv,
      source: (ds.source as unknown as DataSource) ?? { kind: "upload" },
      existing: { id: ds.id, filePath: ds.file_path, columns: ds.columns as unknown as ColumnInfo[] },
    });
    return Response.json({ ok: true, datasetId: ds.id, rows: parsed.rowCount });
  } catch (e) {
    return Response.json({ ok: false, reason: e instanceof Error ? e.message : "Couldn't read the file." });
  }
}

function authorized(request: Request) {
  const secret = process.env.INBOUND_SECRET;
  if (!secret) return false;
  // Basic auth only: a secret in the URL ends up in access logs.
  const basic = /^Basic (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  const given = basic ? Buffer.from(basic, "base64").toString().split(":").slice(1).join(":") : "";
  return given.length > 0 && sameSecret(given, secret);
}
