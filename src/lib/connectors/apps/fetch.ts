import "server-only";

import { createSign } from "node:crypto";
import { lookup as dnsLookup } from "node:dns";
import { lookup } from "node:dns/promises";

import { Agent, fetch } from "undici";

import type { AppId } from "@/lib/connectors/apps/catalog";
import { ga4Rows, razorpay, shopify, tallyLedgers, tallyVouchers, woocommerce, zohoBooks, type Rows } from "@/lib/connectors/apps/map";
import { isPrivateAddress } from "@/lib/connectors/rules";

export type AppConfig = Record<string, string>;
export type AppSecrets = Record<string, string>;

const TIMEOUT = 20_000;
const MAX_RECORDS = 50_000;
type Obj = Record<string, unknown>;

class AppError extends Error {}

// URLs typed by the user (WooCommerce, Tally) must be https on a public host.
async function publicUrl(raw: string, what: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new AppError(`Enter the full ${what} address, starting with https://`);
  }
  if (url.protocol !== "https:") throw new AppError(`The ${what} address must start with https://`);
  const addresses = await lookup(url.hostname, { all: true }).catch(() => []);
  if (!addresses.length) throw new AppError(`Can't find ${url.hostname}.`);
  if (addresses.some((a) => isPrivateAddress(a.address))) throw new AppError("That address points to a private network, which Darshak can't reach.");
  return url;
}

// Checks the address actually being connected to, not just an earlier DNS answer, so a
// host can't pass the check and then re-resolve to a private address (DNS rebinding).
const publicOnly = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
        if (err) return callback(err, addresses);
        const list = addresses as { address: string; family: number }[];
        if (list.some((a) => isPrivateAddress(a.address))) {
          return callback(new AppError("That address points to a private network, which Darshak can't reach."), list);
        }
        callback(null, list);
      });
    },
  },
});

async function request(url: string, init: { headers?: Record<string, string>; method?: string; body?: string | URLSearchParams; what: string }) {
  const res = await fetch(url, { ...init, redirect: "error", dispatcher: publicOnly, signal: AbortSignal.timeout(TIMEOUT) }).catch((e: unknown) => {
    throw new AppError(e instanceof Error && e.name === "TimeoutError" ? `${init.what} didn't answer in time.` : `Couldn't reach ${init.what}.`);
  });
  if (res.status === 401 || res.status === 403) throw new AppError(`${init.what} rejected the key. Check it and its permissions.`);
  if (res.status === 404) throw new AppError(`${init.what} couldn't find that address or account.`);
  if (res.status === 429) throw new AppError(`${init.what} is rate-limiting requests. Try again in a minute.`);
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 160);
    throw new AppError(`${init.what} returned an error (${res.status}). ${detail}`);
  }
  return res;
}

type Res = Awaited<ReturnType<typeof request>>;
const json = async (res: Res) => (await res.json()) as Obj;
const list = (v: unknown): Obj[] => (Array.isArray(v) ? (v as Obj[]) : []);
const need = (v: string | undefined, label: string) => {
  if (!v?.trim()) throw new AppError(`${label} is required.`);
  return v.trim();
};
const yearsAgo = (n: number) => new Date(Date.now() - n * 365 * 86_400_000);

// --- Shopify -------------------------------------------------------------------
async function fetchShopify(cfg: AppConfig, sec: AppSecrets, resource: string, maxPages: number): Promise<Rows> {
  const shop = need(cfg.shop, "Store address").replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(shop)) throw new AppError("Use your store's myshopify.com address, e.g. your-store.myshopify.com.");
  const headers = { "X-Shopify-Access-Token": need(sec.token, "Access token") };
  const path =
    resource === "products"
      ? "products.json?limit=250"
      : resource === "customers"
        ? "customers.json?limit=250&fields=id,created_at,orders_count,total_spent,default_address,accepts_marketing"
        : `orders.json?status=any&limit=250&created_at_min=${yearsAgo(2).toISOString()}`;
  let url: string | null = `https://${shop}/admin/api/2025-01/${path}`;
  const records: Obj[] = [];
  for (let page = 0; url && page < maxPages && records.length < MAX_RECORDS; page++) {
    const res = await request(url, { headers, what: "Shopify" });
    const body = await json(res);
    records.push(...list(body.products ?? body.customers ?? body.orders));
    // Cursor pagination: Link: <…page_info=…>; rel="next"
    url = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get("link") ?? "")?.[1] ?? null;
  }
  if (resource === "products") return shopify.products(records);
  if (resource === "customers") return shopify.customers(records);
  return resource === "order_items" ? shopify.order_items(records) : shopify.orders(records);
}

// --- WooCommerce ---------------------------------------------------------------
async function fetchWoo(cfg: AppConfig, sec: AppSecrets, resource: string, maxPages: number): Promise<Rows> {
  const site = await publicUrl(need(cfg.site, "Store URL"), "store");
  const auth = "Basic " + Buffer.from(`${need(sec.key, "Consumer key")}:${need(sec.secret, "Consumer secret")}`).toString("base64");
  const base = `${site.origin}${site.pathname.replace(/\/$/, "")}/wp-json/wc/v3/${resource === "products" ? "products" : "orders"}`;
  const records: Obj[] = [];
  let pages = 1;
  for (let page = 1; page <= Math.min(pages, maxPages) && records.length < MAX_RECORDS; page++) {
    const after = resource === "products" ? "" : `&after=${yearsAgo(2).toISOString().slice(0, 19)}`;
    const res = await request(`${base}?per_page=100&page=${page}${after}`, { headers: { Authorization: auth }, what: "WooCommerce" });
    pages = Number(res.headers.get("x-wp-totalpages") ?? 1) || 1;
    const body = (await res.json()) as unknown;
    if (!Array.isArray(body)) throw new AppError("That doesn't look like a WooCommerce store (no REST API at /wp-json/wc/v3).");
    records.push(...list(body));
  }
  if (resource === "products") return woocommerce.products(records);
  return resource === "order_items" ? woocommerce.order_items(records) : woocommerce.orders(records);
}

// --- Razorpay --------------------------------------------------------------------
async function fetchRazorpay(cfg: AppConfig, sec: AppSecrets, resource: string, maxPages: number): Promise<Rows> {
  const keyId = need(cfg.key_id, "Key ID");
  if (!/^rzp_(live|test)_[A-Za-z0-9]+$/.test(keyId)) throw new AppError("The Key ID starts with rzp_live_ or rzp_test_.");
  const auth = "Basic " + Buffer.from(`${keyId}:${need(sec.key_secret, "Key secret")}`).toString("base64");
  const kind = ["payments", "orders", "refunds", "settlements"].includes(resource) ? resource : "payments";
  const from = Math.floor(yearsAgo(1).getTime() / 1000);
  const records: Obj[] = [];
  for (let page = 0; page < maxPages && records.length < MAX_RECORDS; page++) {
    const res = await request(`https://api.razorpay.com/v1/${kind}?count=100&skip=${page * 100}&from=${from}`, { headers: { Authorization: auth }, what: "Razorpay" });
    const items = list((await json(res)).items);
    records.push(...items);
    if (items.length < 100) break;
  }
  return razorpay[kind as keyof typeof razorpay](records);
}

// --- Zoho Books --------------------------------------------------------------------
async function fetchZoho(cfg: AppConfig, sec: AppSecrets, resource: string, maxPages: number): Promise<Rows> {
  const region = ["in", "com", "eu", "com.au"].includes(cfg.region) ? cfg.region : "in";
  const tokenRes = await request(`https://accounts.zoho.${region}/oauth/v2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: need(sec.refresh_token, "Refresh token"),
      client_id: need(cfg.client_id, "Client ID"),
      client_secret: need(sec.client_secret, "Client secret"),
      grant_type: "refresh_token",
    }),
    what: "Zoho",
  });
  const token = (await json(tokenRes)).access_token;
  if (typeof token !== "string") throw new AppError("Zoho didn't accept the refresh token. Generate a new one with the ZohoBooks.fullaccess.READ scope.");
  const kind = ["invoices", "bills", "expenses", "customerpayments"].includes(resource) ? resource : "invoices";
  const org = need(cfg.organization_id, "Organization ID");
  const records: Obj[] = [];
  for (let page = 1; page <= maxPages && records.length < MAX_RECORDS; page++) {
    const res = await request(`https://www.zohoapis.${region}/books/v3/${kind}?organization_id=${encodeURIComponent(org)}&page=${page}&per_page=200`, {
      headers: { Authorization: `Zoho-oauthtoken ${token}` },
      what: "Zoho Books",
    });
    const body = await json(res);
    records.push(...list(body[kind]));
    if (!(body.page_context as Obj | undefined)?.has_more_page) break;
  }
  return zohoBooks[kind as keyof typeof zohoBooks](records);
}

// --- Google Analytics 4 (service account) --------------------------------------
const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

async function googleToken(serviceAccountJson: string): Promise<string> {
  let sa: { client_email?: string; private_key?: string };
  try {
    sa = JSON.parse(serviceAccountJson);
  } catch {
    throw new AppError("Paste the whole service account JSON key file.");
  }
  if (!sa.client_email || !sa.private_key) throw new AppError("The JSON key is missing client_email or private_key.");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64url(
    JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/analytics.readonly", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }),
  )}`;
  let signature: string;
  try {
    signature = b64url(createSign("RSA-SHA256").update(unsigned).sign(sa.private_key));
  } catch {
    throw new AppError("The private key in the JSON can't be read.");
  }
  const res = await request("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
    what: "Google",
  });
  const token = (await json(res)).access_token;
  if (typeof token !== "string") throw new AppError("Google didn't issue a token for this service account.");
  return token;
}

const GA_REPORTS: Record<string, { dims: [string, string][]; mets: [string, string][] }> = {
  traffic: {
    dims: [["date", "Date"], ["sessionDefaultChannelGroup", "Channel"]],
    mets: [["sessions", "Sessions"], ["activeUsers", "Users"], ["newUsers", "New users"], ["keyEvents", "Key events"], ["totalRevenue", "Revenue"]],
  },
  pages: { dims: [["date", "Date"], ["pagePath", "Page"]], mets: [["screenPageViews", "Views"], ["activeUsers", "Users"]] },
  geo: { dims: [["date", "Date"], ["region", "State / region"], ["country", "Country"]], mets: [["activeUsers", "Users"], ["sessions", "Sessions"]] },
};

async function fetchGa(cfg: AppConfig, sec: AppSecrets, resource: string, maxPages: number): Promise<Rows> {
  const property = need(cfg.property_id, "Property ID").replace(/^properties\//, "");
  if (!/^\d+$/.test(property)) throw new AppError("The GA4 property ID is a number, e.g. 123456789.");
  const token = await googleToken(need(sec.service_account, "Service account key"));
  const spec = GA_REPORTS[resource] ?? GA_REPORTS.traffic;
  const res = await request(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      dateRanges: [{ startDate: maxPages <= 1 ? "7daysAgo" : "365daysAgo", endDate: "today" }],
      dimensions: spec.dims.map(([name]) => ({ name })),
      metrics: spec.mets.map(([name]) => ({ name })),
      limit: maxPages <= 1 ? 10 : MAX_RECORDS,
    }),
    what: "Google Analytics",
  });
  return ga4Rows(await json(res), spec.dims.map(([, l]) => l), spec.mets.map(([, l]) => l));
}

// --- Tally (XML over HTTP) ----------------------------------------------------------
const xmlEsc = (s: string) => s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
const tallyDate = (v: string | undefined, fallback: Date) => {
  const d = v && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : fallback.toISOString().slice(0, 10);
  return d.replace(/-/g, "");
};

async function fetchTally(cfg: AppConfig, sec: AppSecrets, resource: string): Promise<Rows> {
  const url = await publicUrl(need(cfg.url, "Tally server address"), "Tally server");
  const now = new Date();
  // Default: the current Indian financial year (April–March).
  const fyStart = new Date(Date.UTC(now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1, 3, 1));
  const company = cfg.company?.trim() ? `<SVCURRENTCOMPANY>${xmlEsc(cfg.company.trim())}</SVCURRENTCOMPANY>` : "";
  const ledgers = resource === "ledgers";
  const xml = `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>DarshakData</ID></HEADER>
<BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>${company}
<SVFROMDATE>${tallyDate(cfg.from, fyStart)}</SVFROMDATE><SVTODATE>${tallyDate(cfg.to, now)}</SVTODATE></STATICVARIABLES>
<TDL><TDLMESSAGE><COLLECTION NAME="DarshakData" ISMODIFY="No"><TYPE>${ledgers ? "Ledger" : "Voucher"}</TYPE>
<FETCH>${ledgers ? "Name, Parent, OpeningBalance, ClosingBalance" : "Date, VoucherTypeName, VoucherNumber, PartyLedgerName, Amount, Narration"}</FETCH>
</COLLECTION></TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`;
  const headers: Record<string, string> = { "Content-Type": "text/xml; charset=utf-8" };
  if (sec.password) headers.Authorization = "Basic " + Buffer.from(`tally:${sec.password}`).toString("base64");
  const res = await request(url.toString(), { method: "POST", headers, body: xml, what: "Tally" });
  const text = await res.text();
  if (text.length > 30 * 1024 * 1024) throw new AppError("Tally sent more than 30 MB. Pick a shorter date range.");
  if (!/<ENVELOPE/i.test(text)) throw new AppError("That address didn't answer like Tally. Check the tunnel points to Tally's port 9000.");
  if (ledgers) return tallyLedgers(text);
  return tallyVouchers(text, resource === "sales" ? "Sales" : undefined);
}

// Fetches one resource from an app as rows. `test` reads just the first page.
export async function fetchApp(app: AppId, cfg: AppConfig, sec: AppSecrets, resource: string, { test = false } = {}): Promise<Rows> {
  const pages = test ? 1 : 500;
  try {
    switch (app) {
      case "shopify":
        return await fetchShopify(cfg, sec, resource, pages);
      case "woocommerce":
        return await fetchWoo(cfg, sec, resource, pages);
      case "razorpay":
        return await fetchRazorpay(cfg, sec, resource, pages);
      case "zoho_books":
        return await fetchZoho(cfg, sec, resource, pages);
      case "google_analytics":
        return await fetchGa(cfg, sec, resource, pages);
      case "tally":
        return await fetchTally(cfg, sec, resource);
    }
  } catch (e) {
    if (e instanceof AppError) throw new Error(e.message);
    throw new Error(e instanceof Error ? e.message : "Couldn't read from the app.");
  }
}
