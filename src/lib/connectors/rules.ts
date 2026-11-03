// Pure checks for data connectors: which sheet a link points to, which hosts we
// may connect to, and which SQL we're willing to run. Kept free of I/O so they
// can be unit-tested.

export type SheetTab = { gid: string; name: string };

export type DataSource =
  | { kind: "upload" }
  // tabs: which tabs feed this report (several are combined, with a "Sheet tab" column).
  // hash: fingerprint of the last fetched data, so unchanged syncs skip re-processing.
  | { kind: "gsheet"; url: string; tabs?: SheetTab[]; hash?: string }
  | { kind: "database"; connectionId: string; query: string; hash?: string }
  // Two reports joined on a key column; re-joined on sync so it follows its sources.
  | { kind: "join"; leftId: string; rightId: string; leftKey: string; rightKey: string; how: "left" | "inner"; hash?: string }
  // A business app (Shopify, Razorpay, Tally…) through a saved app connection.
  | { kind: "app"; app: string; connectionId: string; resource: string; hash?: string };

export function sheetIdOf(link: string): string | null {
  const url = sheetExportUrl(link);
  return url ? /\/d\/([a-zA-Z0-9_-]+)\//.exec(url)![1] : null;
}

export function tabExportUrl(sheetId: string, gid: string) {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${encodeURIComponent(gid)}`;
}

// Tab names and ids from a sheet's public "htmlview" page:
//   items.push({name: "Report_Requests", pageUrl: "https:\/\/docs.google.com\/…gid\x3d811223893", …
export function parseSheetTabs(html: string): SheetTab[] {
  const tabs: SheetTab[] = [];
  const re = /items\.push\(\{name: "((?:[^"\\]|\\.)*)", pageUrl: "((?:[^"\\]|\\.)*)"/g;
  for (const m of html.matchAll(re)) {
    const name = unescapeJs(m[1]);
    const gid = /gid=(\d+)/.exec(unescapeJs(m[2]))?.[1];
    if (gid && !tabs.some((t) => t.gid === gid)) tabs.push({ gid, name });
  }
  return tabs;
}

function unescapeJs(s: string) {
  return s
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\(.)/g, "$1");
}

// https://docs.google.com/spreadsheets/d/<id>/edit#gid=<gid>  →  CSV export URL
export function sheetExportUrl(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "docs.google.com") return null;
  const id = /^\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,})/.exec(url.pathname)?.[1];
  if (!id) return null;
  const gid = /(?:^|[#&?])gid=(\d+)/.exec(url.hash + "&" + url.search)?.[1];
  // Without a tab id, Google exports the first tab (gid=0 isn't guaranteed to exist).
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gid ? `&gid=${gid}` : ""}`;
}

// Blocks loopback, private, link-local and other non-public addresses so a
// connection can't be pointed at our own network (SSRF).
export function isPrivateAddress(ip: string): boolean {
  // ::ffff:7f00:1 is 127.0.0.1 written in hex.
  const mappedHex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(ip);
  if (mappedHex) {
    const [h, l] = [parseInt(mappedHex[1], 16), parseInt(mappedHex[2], 16)];
    ip = `${h >> 8}.${h & 255}.${l >> 8}.${l & 255}`;
  }
  const v4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip.replace(/^::ffff:/i, ""));
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  return (
    v6 === "::" ||
    v6 === "::1" ||
    /^f[cd]/.test(v6) || // unique local
    /^fe[89a-f]/.test(v6) || // link-local and old site-local
    v6.startsWith("ff") || // multicast
    v6.startsWith("64:ff9b:") // NAT64 can reach private IPv4
  );
}

// Only a single read-only SELECT (optionally WITH ... SELECT). Comments are stripped first.
export function checkSelectQuery(sql: string): { ok: true; sql: string } | { ok: false; reason: string } {
  const stripped = sql
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .trim()
    .replace(/;\s*$/, "");
  if (!stripped) return { ok: false, reason: "Write a SELECT query." };
  if (stripped.length > 10_000) return { ok: false, reason: "Query is too long." };
  if (stripped.includes(";")) return { ok: false, reason: "Run one query at a time (no semicolons)." };
  if (!/^(select|with)\b/i.test(stripped)) return { ok: false, reason: "Only SELECT queries are allowed." };
  const forbidden = /\b(insert|update|delete|merge|upsert|drop|alter|create|truncate|grant|revoke|copy|call|execute|do|lock|vacuum|set|reset|into\s+outfile|load_file|pg_sleep|sleep|benchmark)\b/i.exec(stripped);
  if (forbidden) return { ok: false, reason: `"${forbidden[1].toUpperCase()}" isn't allowed — Darshak only reads data.` };
  return { ok: true, sql: stripped };
}

export function toCsv(columns: string[], rows: unknown[][]): string {
  const cell = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = v instanceof Date ? v.toISOString() : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\n");
}
