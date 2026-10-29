// What each business app needs to connect, where to find it, and what it can import.
// Shared by the connect dialog (browser) and the fetchers (server).

export type AppId = "shopify" | "woocommerce" | "razorpay" | "zoho_books" | "google_analytics" | "tally";

export type AppField = {
  key: string;
  label: string;
  placeholder?: string;
  secret?: boolean;
  multiline?: boolean;
  date?: boolean;
  options?: { value: string; label: string }[];
};

export type AppInfo = {
  id: AppId;
  name: string;
  blurb: string;
  fields: AppField[];
  resources: { id: string; label: string; hint: string }[];
  steps: string[];
  docs?: string;
};

export const APPS: AppInfo[] = [
  {
    id: "shopify",
    name: "Shopify",
    blurb: "Orders, products and customers from your store.",
    fields: [
      { key: "shop", label: "Store address", placeholder: "your-store.myshopify.com" },
      { key: "token", label: "Admin API access token", placeholder: "shpat_…", secret: true },
    ],
    resources: [
      { id: "orders", label: "Orders", hint: "One row per order: totals, discounts, status, city and state." },
      { id: "order_items", label: "Order line items", hint: "One row per product sold in each order." },
      { id: "products", label: "Products", hint: "Products and variants with price and stock." },
      { id: "customers", label: "Customers", hint: "Orders count and total spent per customer (no contact details)." },
    ],
    steps: [
      "In Shopify admin open Settings → Apps and sales channels → Develop apps → Create an app.",
      "Under Configuration → Admin API scopes allow read_orders, read_products and read_customers, then Save.",
      "Install the app and copy the Admin API access token (starts with shpat_). It's shown once.",
    ],
    docs: "https://help.shopify.com/en/manual/apps/app-types/custom-apps",
  },
  {
    id: "woocommerce",
    name: "WooCommerce",
    blurb: "Orders and products from your WordPress store.",
    fields: [
      { key: "site", label: "Store URL", placeholder: "https://yourstore.com" },
      { key: "key", label: "Consumer key", placeholder: "ck_…", secret: true },
      { key: "secret", label: "Consumer secret", placeholder: "cs_…", secret: true },
    ],
    resources: [
      { id: "orders", label: "Orders", hint: "One row per order: totals, status, payment method, city and state." },
      { id: "order_items", label: "Order line items", hint: "One row per product sold in each order." },
      { id: "products", label: "Products", hint: "Products with price, stock and sales count." },
    ],
    steps: [
      "In WordPress go to WooCommerce → Settings → Advanced → REST API → Add key.",
      "Choose a user, set Permissions to Read, and Generate API key.",
      "Copy the consumer key and consumer secret. Your store must use https.",
    ],
    docs: "https://woocommerce.com/document/woocommerce-rest-api/",
  },
  {
    id: "razorpay",
    name: "Razorpay",
    blurb: "Payments, orders, refunds and settlements.",
    fields: [
      { key: "key_id", label: "Key ID", placeholder: "rzp_live_…" },
      { key: "key_secret", label: "Key secret", secret: true },
    ],
    resources: [
      { id: "payments", label: "Payments", hint: "Amount, status, method (UPI, card…), fee and tax." },
      { id: "orders", label: "Orders", hint: "Orders with amount paid and due." },
      { id: "refunds", label: "Refunds", hint: "Refund amounts and status." },
      { id: "settlements", label: "Settlements", hint: "What reached your bank, with fees and tax." },
    ],
    steps: [
      "In the Razorpay Dashboard open Account & Settings → API Keys.",
      "Generate a key (live or test) and copy the Key ID and Key Secret.",
      "Darshak only reads data — it never creates payments or refunds.",
    ],
    docs: "https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/",
  },
  {
    id: "zoho_books",
    name: "Zoho Books",
    blurb: "Invoices, bills, expenses and payments received.",
    fields: [
      {
        key: "region",
        label: "Data centre",
        options: [
          { value: "in", label: "India (zoho.in)" },
          { value: "com", label: "US (zoho.com)" },
          { value: "eu", label: "Europe (zoho.eu)" },
          { value: "com.au", label: "Australia (zoho.com.au)" },
        ],
      },
      { key: "organization_id", label: "Organization ID", placeholder: "60012345678" },
      { key: "client_id", label: "Client ID", placeholder: "1000.XXXX" },
      { key: "client_secret", label: "Client secret", secret: true },
      { key: "refresh_token", label: "Refresh token", placeholder: "1000.…", secret: true },
    ],
    resources: [
      { id: "invoices", label: "Invoices", hint: "Invoice totals, balance due, status and customer." },
      { id: "bills", label: "Bills", hint: "Vendor bills with totals and balance." },
      { id: "expenses", label: "Expenses", hint: "Expenses by account and vendor." },
      { id: "customerpayments", label: "Payments received", hint: "Customer payments with mode and amount." },
    ],
    steps: [
      "Open api-console.zoho.in (or .com) → Add Client → Self Client. Copy the Client ID and Secret.",
      "In Generate Code, enter scope ZohoBooks.fullaccess.READ, duration 10 minutes, and create the code.",
      "Exchange the code for a refresh token (see Zoho's guide), and find your Organization ID in Zoho Books → Settings → Organization Profile.",
    ],
    docs: "https://www.zoho.com/books/api/v3/oauth/#overview",
  },
  {
    id: "google_analytics",
    name: "Google Analytics",
    blurb: "Website traffic, channels, pages and revenue (GA4).",
    fields: [
      { key: "property_id", label: "GA4 property ID", placeholder: "123456789" },
      { key: "service_account", label: "Service account key (JSON)", placeholder: '{"type": "service_account", …}', secret: true, multiline: true },
    ],
    resources: [
      { id: "traffic", label: "Daily traffic by channel", hint: "Sessions, users, new users, conversions and revenue per day and channel." },
      { id: "pages", label: "Top pages", hint: "Views and users per page per day." },
      { id: "geo", label: "Visitors by state / country", hint: "Users and sessions per region per day." },
    ],
    steps: [
      "In Google Cloud Console create a service account, enable the Google Analytics Data API, and create a JSON key.",
      "In Google Analytics open Admin → Property access management and add the service account's email as Viewer.",
      "Copy the property ID from Admin → Property details and paste the whole JSON key here.",
    ],
    docs: "https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart",
  },
  {
    id: "tally",
    name: "Tally",
    blurb: "Vouchers and ledgers from TallyPrime.",
    fields: [
      { key: "url", label: "Tally server address", placeholder: "https://your-tunnel.example.com" },
      { key: "company", label: "Company name (optional)", placeholder: "As shown in Tally" },
      { key: "from", label: "From date (optional)", date: true },
      { key: "to", label: "To date (optional)", date: true },
      { key: "password", label: "Tunnel password (optional)", secret: true },
    ],
    resources: [
      { id: "vouchers", label: "All vouchers", hint: "Date, type, number, party and amount for every voucher." },
      { id: "sales", label: "Sales vouchers", hint: "Only Sales vouchers — your sales register." },
      { id: "ledgers", label: "Ledgers", hint: "Ledger names, groups and closing balances." },
    ],
    steps: [
      "In TallyPrime press F1 (Help) → Settings → Connectivity, set TallyPrime acts as Server or Both, port 9000.",
      "Tally runs on your computer, so make it reachable over https with a tunnel (e.g. Cloudflare Tunnel or ngrok) and paste that address.",
      "Easier option: in Tally export a report to Excel (Alt+E) and upload it with “Upload a file”.",
    ],
  },
];

export const appInfo = (id: string) => APPS.find((a) => a.id === id);
