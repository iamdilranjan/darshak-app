// Turns each app's API records into flat rows. Pure functions, so they're unit-tested
// without calling the apps. Contact details (emails, phone numbers) are left out.

export type Rows = { columns: string[]; rows: unknown[][] };

type Obj = Record<string, unknown>;
const o = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(o) : []);
const fromUnix = (v: unknown) => (num(v) ? new Date(num(v)! * 1000).toISOString() : null);
const rupees = (paise: unknown) => (num(paise) === null ? null : num(paise)! / 100);

function table(columns: string[], records: Obj[], pick: (r: Obj) => unknown[]): Rows {
  return { columns, rows: records.map(pick) };
}

// --- Shopify ---------------------------------------------------------------
export const shopify = {
  orders: (orders: Obj[]) =>
    table(
      ["Order", "Created at", "Financial status", "Fulfillment status", "Total", "Subtotal", "Discounts", "Tax", "Shipping", "Currency", "Items", "Channel", "City", "State", "Country", "Cancelled"],
      orders,
      (r) => {
        const ship = o(r.shipping_address);
        const shippingTotal = o(o(r.total_shipping_price_set).shop_money).amount;
        return [
          str(r.name),
          str(r.created_at),
          str(r.financial_status),
          str(r.fulfillment_status) ?? "unfulfilled",
          num(r.total_price),
          num(r.subtotal_price),
          num(r.total_discounts),
          num(r.total_tax),
          num(shippingTotal),
          str(r.currency),
          arr(r.line_items).reduce((s, li) => s + (num(li.quantity) ?? 0), 0),
          str(r.source_name),
          str(ship.city),
          str(ship.province),
          str(ship.country),
          r.cancelled_at ? "Yes" : "No",
        ];
      },
    ),
  order_items: (orders: Obj[]) => ({
    columns: ["Order", "Created at", "Product", "Variant", "SKU", "Quantity", "Price", "Line total", "Discount", "State"],
    rows: orders.flatMap((r) =>
      arr(r.line_items).map((li) => [
        str(r.name),
        str(r.created_at),
        str(li.title),
        str(li.variant_title),
        str(li.sku),
        num(li.quantity),
        num(li.price),
        (num(li.price) ?? 0) * (num(li.quantity) ?? 0),
        num(li.total_discount),
        str(o(r.shipping_address).province),
      ]),
    ),
  }),
  products: (products: Obj[]) => ({
    columns: ["Product", "Variant", "SKU", "Type", "Vendor", "Status", "Price", "Compare at price", "Stock", "Created at"],
    rows: products.flatMap((p) =>
      arr(p.variants).map((v) => [
        str(p.title),
        str(v.title),
        str(v.sku),
        str(p.product_type),
        str(p.vendor),
        str(p.status),
        num(v.price),
        num(v.compare_at_price),
        num(v.inventory_quantity),
        str(p.created_at),
      ]),
    ),
  }),
  customers: (customers: Obj[]) =>
    table(["Customer ID", "Created at", "Orders", "Total spent", "State", "City", "Accepts marketing"], customers, (c) => {
      const addr = o(c.default_address);
      return [str(c.id), str(c.created_at), num(c.orders_count), num(c.total_spent), str(addr.province), str(addr.city), c.accepts_marketing ? "Yes" : "No"];
    }),
};

// --- WooCommerce -----------------------------------------------------------
export const woocommerce = {
  orders: (orders: Obj[]) =>
    table(
      ["Order", "Created at", "Status", "Total", "Discount", "Tax", "Shipping", "Currency", "Items", "Payment method", "City", "State", "Country"],
      orders,
      (r) => {
        const bill = o(r.billing);
        return [
          str(r.number ?? r.id),
          str(r.date_created),
          str(r.status),
          num(r.total),
          num(r.discount_total),
          num(r.total_tax),
          num(r.shipping_total),
          str(r.currency),
          arr(r.line_items).reduce((s, li) => s + (num(li.quantity) ?? 0), 0),
          str(r.payment_method_title),
          str(bill.city),
          str(bill.state),
          str(bill.country),
        ];
      },
    ),
  order_items: (orders: Obj[]) => ({
    columns: ["Order", "Created at", "Status", "Product", "SKU", "Quantity", "Line total", "State"],
    rows: orders.flatMap((r) =>
      arr(r.line_items).map((li) => [str(r.number ?? r.id), str(r.date_created), str(r.status), str(li.name), str(li.sku), num(li.quantity), num(li.total), str(o(r.billing).state)]),
    ),
  }),
  products: (products: Obj[]) =>
    table(["Product", "SKU", "Type", "Status", "Price", "Regular price", "Sale price", "Stock", "Total sales", "Created at"], products, (p) => [
      str(p.name),
      str(p.sku),
      str(p.type),
      str(p.status),
      num(p.price),
      num(p.regular_price),
      num(p.sale_price),
      num(p.stock_quantity),
      num(p.total_sales),
      str(p.date_created),
    ]),
};

// --- Razorpay (amounts come in paise) ---------------------------------------
export const razorpay = {
  payments: (items: Obj[]) =>
    table(["Payment ID", "Created at", "Amount", "Currency", "Status", "Method", "Bank / wallet", "Captured", "Fee", "Tax", "Refunded", "Order ID"], items, (p) => [
      str(p.id),
      fromUnix(p.created_at),
      rupees(p.amount),
      str(p.currency),
      str(p.status),
      str(p.method),
      str(p.bank ?? p.wallet ?? (p.method === "card" ? "Card" : null)),
      p.captured ? "Yes" : "No",
      rupees(p.fee),
      rupees(p.tax),
      rupees(p.amount_refunded),
      str(p.order_id),
    ]),
  orders: (items: Obj[]) =>
    table(["Order ID", "Created at", "Amount", "Amount paid", "Amount due", "Currency", "Status", "Attempts", "Receipt"], items, (r) => [
      str(r.id),
      fromUnix(r.created_at),
      rupees(r.amount),
      rupees(r.amount_paid),
      rupees(r.amount_due),
      str(r.currency),
      str(r.status),
      num(r.attempts),
      str(r.receipt),
    ]),
  refunds: (items: Obj[]) =>
    table(["Refund ID", "Created at", "Payment ID", "Amount", "Currency", "Status", "Speed"], items, (r) => [
      str(r.id),
      fromUnix(r.created_at),
      str(r.payment_id),
      rupees(r.amount),
      str(r.currency),
      str(r.status),
      str(r.speed_processed ?? r.speed_requested),
    ]),
  settlements: (items: Obj[]) =>
    table(["Settlement ID", "Created at", "Amount", "Fees", "Tax", "Status", "UTR"], items, (r) => [
      str(r.id),
      fromUnix(r.created_at),
      rupees(r.amount),
      rupees(r.fees),
      rupees(r.tax),
      str(r.status),
      str(r.utr),
    ]),
};

// --- Zoho Books ------------------------------------------------------------
export const zohoBooks = {
  invoices: (items: Obj[]) =>
    table(["Invoice", "Date", "Due date", "Customer", "Status", "Total", "Balance due", "Currency", "Salesperson"], items, (r) => [
      str(r.invoice_number),
      str(r.date),
      str(r.due_date),
      str(r.customer_name),
      str(r.status),
      num(r.total),
      num(r.balance),
      str(r.currency_code),
      str(r.salesperson_name),
    ]),
  bills: (items: Obj[]) =>
    table(["Bill", "Date", "Due date", "Vendor", "Status", "Total", "Balance due", "Currency"], items, (r) => [
      str(r.bill_number),
      str(r.date),
      str(r.due_date),
      str(r.vendor_name),
      str(r.status),
      num(r.total),
      num(r.balance),
      str(r.currency_code),
    ]),
  expenses: (items: Obj[]) =>
    table(["Date", "Account", "Vendor", "Customer", "Status", "Total", "Currency", "Reference"], items, (r) => [
      str(r.date),
      str(r.account_name),
      str(r.vendor_name),
      str(r.customer_name),
      str(r.status),
      num(r.total),
      str(r.currency_code),
      str(r.reference_number),
    ]),
  customerpayments: (items: Obj[]) =>
    table(["Payment", "Date", "Customer", "Mode", "Amount", "Unused amount", "Invoices", "Currency"], items, (r) => [
      str(r.payment_number),
      str(r.date),
      str(r.customer_name),
      str(r.payment_mode),
      num(r.amount),
      num(r.unused_amount),
      str(r.invoice_numbers),
      str(r.currency_code),
    ]),
};

// --- Google Analytics 4 (runReport response) --------------------------------
export function ga4Rows(report: Obj, dimensionLabels: string[], metricLabels: string[]): Rows {
  const rows = arr(report.rows).map((r) => {
    const dims = arr(r.dimensionValues).map((d, i) => {
      const v = str(d.value);
      // GA dates come as YYYYMMDD.
      return i === 0 && v && /^\d{8}$/.test(v) ? `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}` : v;
    });
    const mets = arr(r.metricValues).map((m) => num(m.value));
    return [...dims, ...mets];
  });
  return { columns: [...dimensionLabels, ...metricLabels], rows };
}

// --- Tally (XML export) ------------------------------------------------------
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#13;|&#10;/g, " ").trim();
const tag = (block: string, name: string) => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(block);
  return m ? decode(m[1]) : null;
};
const tallyDate = (v: string | null) => (v && /^\d{8}$/.test(v) ? `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}` : v);
// Tally writes amounts like "-1234.50" or "1,234.50 Dr"; credit/debit sign varies by voucher.
const tallyAmount = (v: string | null) => {
  if (!v) return null;
  const n = Number(v.replace(/,/g, "").replace(/\s*(Dr|Cr)\.?$/i, ""));
  return Number.isFinite(n) ? n : null;
};

export function tallyVouchers(xml: string, onlyType?: string): Rows {
  const blocks = xml.match(/<VOUCHER[\s>][\s\S]*?<\/VOUCHER>/gi) ?? [];
  const rows = blocks
    .map((b) => {
      const amount = tallyAmount(tag(b, "AMOUNT"));
      return [
        tallyDate(tag(b, "DATE")),
        tag(b, "VOUCHERTYPENAME"),
        tag(b, "VOUCHERNUMBER"),
        tag(b, "PARTYLEDGERNAME"),
        amount === null ? null : Math.abs(amount),
        tag(b, "NARRATION"),
      ];
    })
    .filter((r) => !onlyType || String(r[1] ?? "").toLowerCase() === onlyType.toLowerCase());
  return { columns: ["Date", "Voucher type", "Voucher number", "Party", "Amount", "Narration"], rows };
}

export function tallyLedgers(xml: string): Rows {
  const blocks = xml.match(/<LEDGER[\s>][\s\S]*?<\/LEDGER>/gi) ?? [];
  return {
    columns: ["Ledger", "Group", "Opening balance", "Closing balance"],
    rows: blocks.map((b) => [
      tag(b, "NAME") ?? /NAME="([^"]*)"/i.exec(b)?.[1] ?? null,
      tag(b, "PARENT"),
      tallyAmount(tag(b, "OPENINGBALANCE")),
      tallyAmount(tag(b, "CLOSINGBALANCE")),
    ]),
  };
}
