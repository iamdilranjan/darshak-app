import "server-only";

import { lookup } from "node:dns/promises";
import { connect } from "node:net";

import mysql from "mysql2/promise";
import pg from "pg";

import { checkSelectQuery, isPrivateAddress, sheetExportUrl, toCsv } from "@/lib/connectors/rules";

export const MAX_ROWS = 200_000;
const MAX_BYTES = 25 * 1024 * 1024;
const TIMEOUT_MS = 20_000;

export type DbConfig = {
  engine: "postgres" | "mysql";
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  // verify: TLS with certificate check (default) · require: TLS without the check · disable: no TLS
  sslMode: "verify" | "require" | "disable";
  // PEM for providers that sign with their own CA (Supabase, AWS RDS, …).
  caCert?: string | null;
};

function tlsOptions(db: DbConfig) {
  if (db.sslMode === "disable") return null;
  if (db.sslMode === "require") return { rejectUnauthorized: false };
  return { rejectUnauthorized: true, ...(db.caCert ? { ca: db.caCert } : {}) };
}

export type TableData = { columns: string[]; rows: unknown[][]; truncated: boolean };

// --- Google Sheets -----------------------------------------------------------

export async function fetchSheetCsv(link: string): Promise<string> {
  const url = sheetExportUrl(link);
  if (!url) throw new Error("That doesn't look like a Google Sheets link.");

  const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS) });
  const type = res.headers.get("content-type") ?? "";
  // Private sheets redirect to a Google sign-in page (HTML) instead of returning CSV.
  if (!res.ok || type.includes("text/html")) {
    throw new Error('Couldn\'t open the sheet. In Google Sheets, click Share → "Anyone with the link" → Viewer, then try again.');
  }
  const length = Number(res.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) throw new Error("This sheet is larger than 25 MB.");
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error("This sheet is larger than 25 MB.");
  return text;
}

// --- Databases ---------------------------------------------------------------

// Resolves the host once, refuses private addresses, and returns the checked IP.
// We then connect to that IP (with TLS still verified against the hostname), so a
// DNS answer can't change between the check and the connection.
async function resolvePublicHost(host: string): Promise<string> {
  const addresses = await lookup(host, { all: true }).catch(() => {
    throw new Error(`Can't find the database host "${host}".`);
  });
  if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new Error("That host points to a private network address, which Darshak can't connect to.");
  }
  return addresses[0].address;
}

export async function runSelect(db: DbConfig, sql: string, limit = MAX_ROWS): Promise<TableData> {
  const checked = checkSelectQuery(sql);
  if (!checked.ok) throw new Error(checked.reason);
  const ip = await resolvePublicHost(db.host);
  // Ask for one extra row so we can tell the user when results were cut off.
  const wrapped = `select * from (${checked.sql}) as darshak_q limit ${limit + 1}`;

  if (db.engine === "postgres") {
    const client = new pg.Client({
      host: ip,
      port: db.port,
      database: db.database,
      user: db.username,
      password: db.password,
      ssl: tlsOptions(db) ? { ...tlsOptions(db), servername: db.host } : false,
      connectionTimeoutMillis: 10_000,
      statement_timeout: TIMEOUT_MS,
      query_timeout: TIMEOUT_MS + 2_000,
    });
    await client.connect().catch((e: Error) => {
      throw new Error(`Couldn't connect to PostgreSQL: ${friendlyTlsError(e.message)}`);
    });
    try {
      // Belt and braces: even if a write slipped past the checks, the database refuses it.
      await client.query("begin transaction read only");
      const res = await client.query({ text: wrapped, rowMode: "array" });
      await client.query("rollback");
      return shape(res.fields.map((f) => f.name), res.rows as unknown[][], limit);
    } finally {
      await client.end().catch(() => {});
    }
  }

  const conn = await mysql
    .createConnection({
      // TLS is verified against the hostname, but the socket goes to the vetted IP.
      host: db.host,
      stream: () => connect({ host: ip, port: db.port }),
      port: db.port,
      database: db.database,
      user: db.username,
      password: db.password,
      ssl: tlsOptions(db) ?? undefined,
      connectTimeout: 10_000,
      dateStrings: true,
      multipleStatements: false,
    })
    .catch((e: Error) => {
      throw new Error(`Couldn't connect to MySQL: ${friendlyTlsError(e.message)}`);
    });
  try {
    await conn.query("set session transaction read only");
    await conn.query(`set session max_execution_time = ${TIMEOUT_MS}`).catch(() => {});
    const [rows, fields] = await conn.query({ sql: wrapped, rowsAsArray: true, timeout: TIMEOUT_MS });
    return shape((fields ?? []).map((f) => f.name), rows as unknown[][], limit);
  } finally {
    await conn.end().catch(() => {});
  }
}

function friendlyTlsError(message: string) {
  return /self[- ]signed|unable to verify|certificate/i.test(message)
    ? `${message}. This provider uses its own certificate authority — paste its CA certificate (from the provider's dashboard) to keep the connection verified.`
    : message;
}

function shape(columns: string[], rows: unknown[][], limit: number): TableData {
  const truncated = rows.length > limit;
  return { columns, rows: truncated ? rows.slice(0, limit) : rows, truncated };
}

export function tableToCsv(data: TableData) {
  const csv = toCsv(data.columns, data.rows);
  if (csv.length > MAX_BYTES) throw new Error("The query returned more than 25 MB. Add filters or select fewer columns.");
  return csv;
}
