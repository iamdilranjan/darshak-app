# Darshak SaaS â€” Task Checklist

Purane Flask app ([darshak-business-analyst-agent](https://github.com/iamdilranjan/darshak-business-analyst-agent))
ko Next.js + TypeScript mein multi-user SaaS ke roop mein dobara banana.

**Stack:** Next.js (App Router) Â· TypeScript Â· Tailwind + shadcn/ui Â· Supabase (Auth, Postgres, Storage, RLS) Â·
DuckDB Â· ECharts Â· LLM (text-to-SQL) Â· Stripe/Razorpay Â· Vercel

**Decisions (badal sakte hain):**
- AI key: platform key, plans mein AI message limit (BYO key optional baad mein)
- MVP customization: dashboard builder, chart customization, custom metrics, AI context
- Baad mein (paid plans): branding/white-label, scheduled reports, alerts

---

## Phase 0 â€” Setup
- [x] Next.js + TypeScript + Tailwind project
- [x] shadcn/ui setup
- [x] Basic landing page
- [x] Task checklist + README + `.env.example`
- [x] GitHub Actions CI (lint, typecheck, build)
- [x] Private GitHub repo
- [ ] Vercel par deploy (preview + production)

## Phase 1 â€” Auth + Multi-tenant
- [x] Supabase project banana (dev, free tier)
- [x] Supabase client (browser + server) + proxy/session refresh
- [x] Login / signup page (Google + email magic link) â€” code ready
- [x] Supabase dashboard: publishable key, redirect URLs
- [x] Login flow end-to-end test (email magic link)
- [ ] Google provider setup (Google Cloud OAuth client)
- [x] Custom SMTP (abhi Gmail App Password, sender "Darshak")
- [ ] Domain lene ke baad Resend SMTP + branded auth email templates
- [x] Protected `/app` area + logout
- [x] DB tables: `profiles`, `organizations`, `members` (roles: owner/admin/member)
- [x] RLS policies â€” har org ka data alag (SQL test se verify kiya)
- [x] Signup par personal organization auto-create
- [x] Organization switcher (sidebar, cookie)
- [x] Members invite (link, 7 din) + role badalna + remove/leave (SQL test)

## Phase 2 â€” Data upload
- [x] Private storage bucket (path: `org_id/dataset_id/...`), 25 MB limit, storage RLS
- [x] Upload UI (drag & drop, step progress), size + type checks
- [x] `datasets` table (name, file path, columns, preview, row count) + RLS (SQL test se verify)
- [x] File parse (CSV/Excel/JSON) + column type detection (unit tests)
- [x] Datasets list, detail page (columns + preview), delete
- [ ] Upload end-to-end test (login karke asli file)

## Phase 3 â€” Analysis
- [x] Analysis engine (browser mein, upload ke waqt) + unit tests
- [x] Column profiling (types, nulls, unique, min/max/mean/median, date range, top values)
- [x] Auto insights (summary, trend, top performer, correlation, outliers, missing data)
- [x] Auto charts (trend line, category bars, distribution) â€” validated colors, tooltip, table view
- [x] Dataset page: insights + charts; purane datasets ke liye "Analyze" button
- [ ] Analysis end-to-end test (login karke asli upload)

## Phase 4 â€” Customization
- [x] `dashboards`, `widgets`, `dataset_metrics` tables + RLS (cross-workspace SQL test)
- [x] Query engine (filter â†’ group â†’ aggregate â†’ sort) + safe formula parser, unit tests
- [x] Dashboards list, create, rename, delete
- [x] Drag-drop + resize builder (react-grid-layout v2), layout auto-save, mobile stacked view
- [x] Widget editor: KPI/bar/column/line/table, measure + calculation, group by (date periods), filters, top N, color, number format, live preview
- [x] Custom metrics / formulas (Profit = [Revenue] - [Cost]) on dataset page, usable in widgets
- [ ] Dashboard end-to-end test (login karke)
- [ ] Org settings: AI business context, language, currency (Phase 5 ke saath)

## Phase 5 â€” AI chat (Groq)
- [x] `chats`, `chat_messages` (har user ke private) + `organizations.ai_context` + RLS (SQL test)
- [x] AI query tool â†’ hamara query engine (SQL/DuckDB ki jagah: safe, verifiable, dashboard-ready) + strict argument validation (tests)
- [x] Groq streaming client, tool loop (max 5 steps), system prompt (dataset schema + stats, Hindi/Hinglish support)
- [x] Chat UI: history sidebar, live streaming answers, markdown, har answer ke saath chart/KPI/table
- [x] Visual card: chart type switch, "Show query", "Add to dashboard"
- [x] Suggested questions, Ask AI button on dataset page, per-user daily limit (AI_DAILY_LIMIT)
- [ ] GROQ_API_KEY add karke live test
- [x] Workspace settings page: naam, AI business context, apni Groq key (encrypted)

## Unified Report view (v1) â€” ek file, ek screen
- [x] Har file = ek Report: summary + insights â†’ KPIs â†’ charts â†’ data, ek hi page
- [x] Upload pe auto-report (KPIs + charts, kisi bhi data ke liye) + unit tests
- [x] Global filter bar (date range + presets, top 3 categories) â€” KPIs, charts aur AI sab pe lagta hai
- [x] KPI: pichhle mahine se tulna (â–²/â–¼ %) + sparkline
- [x] AI chat right panel mein (phone pe sheet), "Pin to report"
- [x] Customize: report ke charts drag/resize/edit/delete, Add chart
- [x] Add data: same columns wali files merge (tests), mismatch pe saaf message
- [x] Home = reports + upload; sidebar sirf Home + Settings; purane URLs redirect
- [ ] Login karke end-to-end test (upload â†’ report â†’ filter â†’ chat â†’ pin â†’ add data)
- [x] v2: Data check (upload ke baad column types confirm, âš  hints) â€” types har jagah yaad rehte hain
- [x] v2: âœ¨ Explain button har chart pe â†’ AI panel
- [x] v2: Export PDF (print layout, A4 landscape, filters header)
- [x] v2: Share link â€” read-only snapshot (raw data nahi), expiry, revoke; filtered share mein whole-file summary nahi

## Phase 6 â€” Reports & sharing
- [ ] PDF export
- [ ] Share link (read-only, expiry)
- [ ] CSV/JSON export

## Phase 7 â€” Billing
- [x] Plans: Free / Pro / Business + limits (reports, people, AI/day)
- [ ] Stripe ya Razorpay checkout + webhooks
- [x] Usage limits enforce — DB triggers + chat route (SQL test)
- [x] Plan & billing page (abhi upgrade email se; Razorpay baaki)

## Phase 8 â€” Launch-ready
- [ ] Tests: Vitest (unit) + Playwright (e2e)
- [ ] Sentry (errors) + PostHog (analytics)
- [ ] Rate limiting (Upstash)
- [ ] Security headers, input validation (zod)
- [x] Privacy Policy, Terms (DPDP Act) — lawyer se review karwana
- [ ] Custom domain + production Supabase
- [ ] Landing page polish, pricing page, docs

## Later
- [ ] Branding / white-label
- [ ] Scheduled email reports
- [ ] Alerts (metric thresholds)
- [ ] Database connectors (PostgreSQL, MySQL, Google Sheets)

## Charts
- [x] Bar, Column, Line, Area, KPI, Table, Donut, Treemap, Funnel, Pareto, Lollipop, Waterfall, Histogram
- [x] Stacked, Grouped, Heatmap, Scatter, Bubble, Box plot
- [x] Forecast (line/area, summary insight, AI)
- [ ] Later: Radar, seasonal forecast, Alerts



## Data connectors
- [x] Google Sheets (link share) import + Sync
- [x] PostgreSQL / MySQL: encrypted connections, read-only SELECT, preview, import, Sync, SSRF guard, SSL modes + CA cert
- [ ] Production: set DATA_ENCRYPTION_KEY in hosting env (same value as local if connections exist)
- [x] Sheet tab picker (multi-select, combine) + live auto-sync while open
- [x] One Add data button with source picker
- [ ] Later: Google OAuth for private sheets, background sync when nobody is viewing


## Workspace admin (v3)
- [x] Sidebar: Home, Reports (ek page, saare reports), Connections, Shared links, Team, Settings, Plan & billing + usage
- [x] Home = overview dashboard (reports, rows, live sources, team, AI answers, shares, 14-din activity, setup checklist)
- [x] Workspace ki apni Groq key (Settings → AI), warna platform key
- [x] Background sync cron (/api/cron/sync, Vercel Cron) — SUPABASE_SECRET_KEY + CRON_SECRET chahiye
- [ ] Razorpay checkout + webhook (plan auto-upgrade)
- [x] Viewer role (sirf dekh sake + AI) — DB policies + UI (SQL test)

## Features v4
- [x] Saved views + KPI comparison (month / last year / range vs previous / same dates last year)
- [x] Excel/CSV export (har chart + filtered data), India map (state tile grid)
- [x] Join two reports on a key (live, re-joins on sync)
- [x] Chart comments with @mentions
- [x] AI: "kyun hua?" (explain_change waterfall), "report banao" + Add all, voice (EN/HI)
- [x] Home: AI across all reports
- [x] Automations: scheduled summary + alerts by email (Resend), templates, send test, history
- [x] Apps: Shopify, WooCommerce, Razorpay, Zoho Books, Google Analytics 4, Tally (mapper tests; live test baaki)
- [x] Update a report by email (Postmark-style inbound webhook)
- [ ] Live test: har app ke asli keys se, Resend domain, inbound email provider
- [ ] Automations ke liye har 15 min wala scheduler (Vercel Pro ya cron-job.org)
