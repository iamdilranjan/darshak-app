import Link from "next/link";
import {
  ArrowRightIcon,
  BellRingIcon,
  CalendarClockIcon,
  CheckIcon,
  EyeIcon,
  FileDownIcon,
  IndianRupeeIcon,
  KeyRoundIcon,
  LanguagesIcon,
  LockIcon,
  MergeIcon,
  MessageSquareIcon,
  MicIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { BrandLogo } from "@/components/connectors/brand-logo";
import { ProductPreview } from "@/components/marketing/product-preview";
import { SampleIndiaMap } from "@/components/marketing/sample-map";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { Reveal } from "@/components/motion/reveal";
import { TypeOnce } from "@/components/motion/type-once";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

const integrations: { brand: string; name: string }[] = [
  { brand: "upload", name: "Excel & CSV" },
  { brand: "gsheet", name: "Google Sheets" },
  { brand: "tally", name: "Tally" },
  { brand: "zoho_books", name: "Zoho Books" },
  { brand: "shopify", name: "Shopify" },
  { brand: "woocommerce", name: "WooCommerce" },
  { brand: "razorpay", name: "Razorpay" },
  { brand: "google_analytics", name: "Google Analytics" },
  { brand: "postgres", name: "PostgreSQL" },
  { brand: "mysql", name: "MySQL" },
];

const faqs = [
  { q: "Do I need to know SQL, formulas or coding?", a: "No. Add your data and ask in plain English, Hindi or Hinglish. Every chart shows the calculation behind it, so you can always check it." },
  {
    q: "Which data can I connect?",
    a: "Excel, CSV and JSON files; Google Sheets (pick the tabs); PostgreSQL and MySQL; and Shopify, WooCommerce, Razorpay, Zoho Books, Google Analytics and Tally. Connected reports refresh on their own.",
  },
  { q: "Does it work with Tally?", a: "Yes. Connect TallyPrime to pull vouchers and ledgers, or export any Tally report to Excel and upload it — or simply email it to your report's address." },
  { q: "Can reports come to my email automatically?", a: "Yes. Automations send a summary with KPIs and an AI note daily, weekly or monthly, and alerts when a number crosses a limit or moves sharply." },
  {
    q: "Is my data safe?",
    a: "Each workspace is isolated at the database level, keys are encrypted, connections are read-only, and shared links show only the charts you chose — never the raw file. Your data is never used to train AI.",
  },
  {
    q: "How much does it cost?",
    a: `Start free with ${PLANS.free.limits.reports} reports. Pro is ${PLANS.pro.price}/month and Business ${PLANS.business.price}/month per workspace. Your own AI key removes the daily AI limit on any plan.`,
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader dark />
      <main className="flex-1">
        <Hero />
        <Proof />
        <Bento />
        <Steps />
        <MadeForIndia />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}

function Hero() {
  return (
    <section className="relative -mt-16 overflow-hidden bg-[#07080A] pt-16 text-white">
      {/* Grid and glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(70%_60%_at_50%_0%,#000_30%,transparent_100%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[#E41F07]/25 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute top-[420px] -right-40 h-[360px] w-[520px] rounded-full bg-[#FFB020]/10 blur-[110px]" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 pt-20 text-center sm:px-6 lg:pt-28">
        <Link
          href="#features"
          className="group flex animate-fade-up items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pr-3 pl-1 text-xs text-white/80 backdrop-blur transition-colors hover:border-white/30"
        >
          <span className="rounded-full bg-[#E41F07] px-2 py-0.5 text-[10px] font-semibold text-white">New</span>
          Automations, India map and business-app connectors
          <ArrowRightIcon className="size-3 transition-transform group-hover:translate-x-0.5" />
        </Link>

        <h1
          style={{ animationDelay: "80ms" }}
          className="mt-7 max-w-4xl animate-fade-up text-[2.6rem] leading-[1.04] font-bold tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl"
        >
          See what&apos;s{" "}
          <span className="bg-gradient-to-r from-[#FF6A4D] via-[#FF9B3D] to-[#FFC94D] bg-clip-text text-transparent">really happening</span> in
          your business
        </h1>
        <p style={{ animationDelay: "160ms" }} className="mt-6 max-w-2xl animate-fade-up text-base leading-relaxed text-pretty text-white/65 sm:text-lg">
          Darshak is the AI analyst for Indian businesses. Connect Excel, Tally, Shopify or your database — get the report, know what changed
          and why, and wake up to a summary in your inbox.
        </p>
        <div style={{ animationDelay: "240ms" }} className="mt-9 flex w-full animate-fade-up flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <Link
            href="/login"
            className={cn(buttonVariants({ size: "lg" }), "h-12 w-full px-6 text-[15px] shadow-[0_8px_30px_-6px_rgba(228,31,7,0.6)] sm:w-auto")}
          >
            Start free — no card needed
            <ArrowRightIcon />
          </Link>
          <Link
            href="#how-it-works"
            className="flex h-12 w-full items-center justify-center rounded-lg border border-white/15 bg-white/5 px-6 text-[15px] font-medium text-white backdrop-blur transition-colors hover:bg-white/10 sm:w-auto"
          >
            See how it works
          </Link>
        </div>
        <ul style={{ animationDelay: "320ms" }} className="mt-7 flex animate-fade-up flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/55">
          {["₹, lakh & crore built in", "English & Hindi", "Read-only & encrypted"].map((t) => (
            <li key={t} className="flex items-center gap-1.5">
              <CheckIcon className="size-4 text-[#4ADE80]" />
              {t}
            </li>
          ))}
        </ul>

        {/* Product window */}
        <div style={{ animationDelay: "380ms" }} className="relative mt-16 w-full max-w-5xl animate-fade-up">
          <div aria-hidden="true" className="absolute inset-x-10 -top-6 bottom-10 rounded-[28px] bg-gradient-to-b from-[#E41F07]/40 to-transparent blur-3xl" />
          <div className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur sm:p-3">
            <div className="flex items-center gap-2 px-2 pb-2.5 sm:pb-3">
              <span className="size-2.5 rounded-full bg-[#FF5F57]" />
              <span className="size-2.5 rounded-full bg-[#FEBC2E]" />
              <span className="size-2.5 rounded-full bg-[#28C840]" />
              <span className="mx-auto hidden rounded-md bg-white/5 px-3 py-1 font-mono text-[11px] text-white/45 sm:block">darshak.app/reports/shopify-orders</span>
            </div>
            <div className="overflow-hidden rounded-xl text-left text-foreground">
              <ProductPreview />
            </div>
          </div>
        </div>
      </div>

      {/* Integrations marquee */}
      <div className="relative mt-16 border-t border-white/10 py-8">
        <p className="mb-5 text-center text-xs font-medium tracking-[0.18em] text-white/40 uppercase">Connects with the tools you already use</p>
        <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
          <div className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
            {[...integrations, ...integrations].map((i, n) => (
              <div
                key={`${i.name}-${n}`}
                aria-hidden={n >= integrations.length || undefined}
                className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pr-4 pl-1.5"
              >
                <BrandLogo brand={i.brand} size="sm" className="size-7 rounded-full border-0 [&_svg]:size-4" />
                <span className="text-sm font-medium whitespace-nowrap text-white/80">{i.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Proof() {
  const stats = [
    { value: "10", label: "data sources, from Excel to Tally" },
    { value: "20+", label: "chart types, India map included" },
    { value: "2", label: "languages — English & Hindi" },
    { value: "24×7", label: "watching your numbers for you" },
  ];
  return (
    <section className="border-b border-border bg-card">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-2 divide-border px-4 sm:px-6 md:grid-cols-4 md:divide-x">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-1 px-2 py-8 md:px-6">
            <span className="text-3xl font-bold tracking-tight text-foreground">{s.value}</span>
            <span className="text-sm text-muted-foreground">{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Bento() {
  const card = "relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card";
  return (
    <section id="features" className="scroll-mt-16 bg-muted/40">
      <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
        <Heading eyebrow="Features" title="Everything an analyst would do. Automatically." description="One screen per report — summary, KPIs, charts and an AI that explains them." />

        <div className="mt-14 grid gap-4 md:grid-cols-6">
          {/* AI explains why */}
          <Reveal className={cn(card, "flex flex-col md:col-span-4 md:row-span-2")}>
            <CardTitle icon={SparklesIcon} title="Ask why — get the reason" text="Darshak finds which region, product or channel moved your number, in English, Hindi or Hinglish." />
            <div className="mt-6 flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4">
              <div className="ml-auto flex max-w-xs items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm text-primary-foreground">
                <MicIcon className="size-3.5 shrink-0 opacity-80" />
                <TypeOnce text="March mein sales kyun giri?" delay={400} speed={40} />
              </div>
              <p className="min-h-[3lh] text-sm leading-relaxed text-foreground">
                <TypeOnce text="Sales fell ₹2.4L (−9%). South (−₹1.6L) and Bags (−₹0.9L) explain most of it; West grew ₹0.4L." delay={1600} speed={16}>
                  Sales fell <span className="font-semibold text-[#D81A1A]">₹2.4L (−9%)</span>. <span className="font-semibold">South</span> (−₹1.6L)
                  and <span className="font-semibold">Bags</span> (−₹0.9L) explain most of it; West grew ₹0.4L.
                </TypeOnce>
              </p>
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
                <p className="text-xs font-medium text-muted-foreground">What moved sales · Feb → Mar</p>
                {[
                  { c: "South", v: -1.6 },
                  { c: "Bags", v: -0.9 },
                  { c: "North", v: -0.3 },
                  { c: "West", v: 0.4 },
                ].map((row, i) => (
                  <div key={row.c} className="grid grid-cols-[56px_1fr_52px] items-center gap-3 text-xs">
                    <span className="text-muted-foreground">{row.c}</span>
                    <div className="relative h-2.5">
                      <span className="absolute top-0 left-1/2 h-2.5 w-px bg-border" />
                      <div
                        className={cn(
                          "absolute top-0 h-2.5 animate-[grow-x_1s_cubic-bezier(0.22,1,0.36,1)_both] rounded-sm",
                          row.v < 0 ? "right-1/2 origin-right bg-[#D81A1A]" : "left-1/2 origin-left bg-[#179F14]",
                        )}
                        style={{ width: `${(Math.abs(row.v) / 1.6) * 50}%`, animationDelay: `${3.6 + i * 0.15}s` }}
                      />
                    </div>
                    <span className={cn("text-right font-medium tabular-nums", row.v < 0 ? "text-[#D81A1A]" : "text-[#179F14]")}>
                      {row.v > 0 ? "+" : "−"}₹{Math.abs(row.v)}L
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
              <span className="text-xs text-muted-foreground">Try asking</span>
              {["Build me a monthly sales review", "Agle 3 mahine ka forecast?", "Top 5 products by profit"].map((q) => (
                <span key={q} className="rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground">
                  {q}
                </span>
              ))}
            </div>
          </Reveal>

          {/* Forecast */}
          <Reveal delay={80} className={cn(card, "md:col-span-2")}>
            <CardTitle title="Forecasts, honestly" text="Next 3 months with a likely range — never a fake certainty." />
            <svg viewBox="0 0 220 80" className="mt-5 w-full" aria-hidden="true">
              <path d="M150 34 L220 18 L220 46 L150 50 Z" fill="#E41F07" opacity=".1" />
              <polyline points="0,62 25,58 50,60 75,48 100,50 125,40 150,42" fill="none" stroke="#E41F07" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              <polyline points="150,42 185,36 220,32" fill="none" stroke="#E41F07" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />
              <circle cx="150" cy="42" r="4" fill="#E41F07" stroke="#fff" strokeWidth="2" />
            </svg>
          </Reveal>

          {/* India map */}
          <Reveal delay={160} className={cn(card, "md:col-span-2")}>
            <CardTitle title="India, state by state" text="Columns of states become a map automatically." />
            <div className="mt-3 h-44">
              <SampleIndiaMap />
            </div>
          </Reveal>

          {/* Automations */}
          <Reveal className={cn(card, "md:col-span-3")}>
            <CardTitle icon={CalendarClockIcon} title="Your numbers come to you" text="Daily summaries and instant alerts by email. Set once, forget." />
            <div className="mt-5 flex flex-col gap-2.5">
              <div className="animate-float rounded-xl border border-border bg-background p-3.5 shadow-card-lg">
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-[#2F80ED]" />
                  Daily summary · 9:00 AM
                </div>
                <p className="mt-1.5 text-sm font-semibold text-foreground">Revenue ₹4.8L yesterday · ▲ 6%</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Led by West. Bags still below last week — worth a look.</p>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#D98900]/30 bg-[#FFF6E6] p-3.5">
                <BellRingIcon className="mt-0.5 size-4 shrink-0 text-[#D98900]" />
                <p className="text-xs leading-relaxed text-[#6B4300]">
                  <span className="font-semibold">Alert:</span> Revenue fell 23.5% today (₹5.1L → ₹3.9L)
                </p>
              </div>
            </div>
          </Reveal>

          {/* Connect */}
          <Reveal delay={80} className={cn(card, "md:col-span-3")}>
            <CardTitle title="Connect everything, stay live" text="Sheets, Tally, Shopify, Razorpay, Zoho and databases refresh on their own." />
            <div className="mt-5 grid grid-cols-5 gap-2.5">
              {integrations.map((i) => (
                <div key={i.name} title={i.name} className="flex aspect-square items-center justify-center rounded-xl border border-border bg-background">
                  <BrandLogo brand={i.brand} className="border-0 bg-transparent" />
                </div>
              ))}
            </div>
          </Reveal>

          {/* Smaller capabilities */}
          {[
            { icon: MergeIcon, title: "Join reports", text: "Sales + Products by Product ID — VLOOKUP for whole files." },
            { icon: CalendarClockIcon, title: "Compare any period", text: "vs last month, last year or any range. Save views you reuse." },
            { icon: MessageSquareIcon, title: "Comments & roles", text: "@mention teammates on a chart. View-only access for clients." },
          ].map((f, i) => (
            <Reveal key={f.title} delay={i * 80} className={cn(card, "md:col-span-2")}>
              <CardTitle icon={f.icon} title={f.title} text={f.text} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Steps() {
  const steps = [
    { n: "01", title: "Bring your data", text: "Upload Excel or CSV, or connect Sheets, Tally, Shopify, Razorpay, Zoho or your database." },
    { n: "02", title: "Get the report", text: "Summary, KPIs with change, charts and a forecast — built for you in seconds." },
    { n: "03", title: "Ask, automate, share", text: "Ask the AI, schedule summaries and alerts, and share read-only links or PDFs." },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-16 border-y border-border bg-card">
      <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
        <Heading eyebrow="How it works" title="From spreadsheet to decision in three steps" description="No setup and no data team. If you can open Excel, you can use Darshak." />
        <div className="relative mt-14 grid gap-8 md:grid-cols-3">
          <div aria-hidden="true" className="absolute top-7 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block" />
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 120} className="relative flex flex-col items-center text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl border border-border bg-card text-lg font-bold text-primary shadow-card">{s.n}</span>
              <h3 className="mt-5 text-lg font-semibold text-foreground">{s.title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function MadeForIndia() {
  const local = [
    { icon: IndianRupeeIcon, title: "₹, lakh & crore", text: "Numbers read the way you talk — ₹4.8L, ₹1.2Cr — with India's financial year." },
    { icon: LanguagesIcon, title: "English, Hindi, Hinglish", text: "Ask by text or voice, the way you'd ask your CA or manager." },
    { icon: FileDownIcon, title: "Tally, Zoho & Razorpay", text: "The tools Indian businesses actually run on, connected directly." },
  ];
  const security = [
    { icon: ShieldCheckIcon, title: "Workspace isolation", text: "Row-level security keeps every workspace separate." },
    { icon: LockIcon, title: "Encrypted keys", text: "Passwords and app keys are encrypted, never shown again." },
    { icon: EyeIcon, title: "Read-only access", text: "Darshak never writes to your apps or databases." },
    { icon: KeyRoundIcon, title: "Roles that fit", text: "Owner, admin, member and view-only." },
  ];
  return (
    <section id="security" className="relative scroll-mt-16 overflow-hidden bg-[#07080A] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-40 h-[420px] w-[620px] rounded-full bg-[#E41F07]/15 blur-[120px]" />
      <div className="relative mx-auto grid w-full max-w-6xl gap-14 px-4 py-24 sm:px-6 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-[#FF8A66]">Made for India</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl">Built for how Indian businesses work</h2>
          <div className="mt-10 flex flex-col gap-6">
            {local.map((f) => (
              <Reveal key={f.title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                  <f.icon className="size-5 text-[#FF8A66]" />
                </span>
                <div>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-[#FF8A66]">Security</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl">Your data stays yours</h2>
          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {security.map((s, i) => (
              <Reveal key={s.title} delay={i * 80} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <s.icon className="size-5 text-[#4ADE80]" />
                <h3 className="mt-3 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-white/60">{s.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-16 bg-card">
      <div className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
        <Heading eyebrow="Pricing" title="Start free. Grow when you're ready." description="Per workspace, billed monthly. Prices exclude GST." />
        <div className="mt-14 grid items-stretch gap-5 md:grid-cols-3">
          {Object.values(PLANS).map((p, i) => {
            const pro = p.id === "pro";
            return (
              <Reveal
                key={p.id}
                delay={i * 100}
                className={cn(
                  "relative flex flex-col gap-5 rounded-2xl border p-7",
                  pro ? "border-transparent bg-[#07080A] text-white shadow-[0_30px_60px_-25px_rgba(228,31,7,0.5)]" : "border-border bg-card shadow-card",
                )}
              >
                {pro && <span className="absolute -top-3 left-7 rounded-full bg-[#E41F07] px-3 py-1 text-[11px] font-semibold text-white">Most popular</span>}
                <div>
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p className={cn("mt-1 text-sm", pro ? "text-white/60" : "text-muted-foreground")}>{p.blurb}</p>
                </div>
                <p className="text-4xl font-bold tracking-tight">
                  {p.price}
                  <span className={cn("text-sm font-normal", pro ? "text-white/50" : "text-muted-foreground")}> / month</span>
                </p>
                <ul className="flex flex-1 flex-col gap-2.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2.5">
                      <CheckIcon className={cn("mt-0.5 size-4 shrink-0", pro ? "text-[#4ADE80]" : "text-[#179F14]")} />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href="/login" className={cn(buttonVariants({ variant: pro ? "default" : "outline" }), "h-11")}>
                  {p.id === "free" ? "Start free" : `Start with ${p.name}`}
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t border-border bg-muted/40">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.5fr]">
        <Heading align="left" eyebrow="FAQ" title="Questions, answered" description="Can't find what you're looking for? Write to us and we'll reply within a day." />
        <div className="rounded-2xl border border-border bg-card px-6 shadow-card">
          <Accordion className="w-full">
            {faqs.map((faq) => (
              <AccordionItem key={faq.q} value={faq.q}>
                <AccordionTrigger className="py-5 text-left text-[15px] font-medium">{faq.q}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{faq.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="bg-muted/40 px-4 pb-24 sm:px-6">
      <Reveal className="relative mx-auto w-full max-w-6xl overflow-hidden rounded-3xl bg-[#07080A] px-6 py-16 text-center text-white sm:px-12">
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 left-1/2 h-[360px] w-[700px] -translate-x-1/2 rounded-full bg-[#E41F07]/35 blur-[100px]" />
        <div className="relative flex flex-col items-center">
          <LogoMark onDark className="size-12" />
          <h2 className="mt-6 max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-5xl">See your business clearly, every morning</h2>
          <p className="mt-4 max-w-lg text-white/60">Create your free workspace in under a minute. No credit card, no setup, no data team.</p>
          <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "mt-8 h-12 px-7 text-[15px] shadow-[0_8px_30px_-6px_rgba(228,31,7,0.6)]")}>
            Get started free
            <ArrowRightIcon />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

function CardTitle({ icon: Icon, title, text }: { icon?: React.ComponentType<{ className?: string }>; title: string; text: string }) {
  return (
    <div>
      {Icon && (
        <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4.5" />
        </span>
      )}
      <h3 className="text-lg font-semibold tracking-tight text-foreground">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}

function Heading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description: string;
  align?: "center" | "left";
}) {
  return (
    <Reveal className={cn("flex max-w-2xl flex-col gap-3", align === "center" && "mx-auto items-center text-center")}>
      <p className="text-sm font-semibold text-primary">{eyebrow}</p>
      <h2 className="text-3xl font-bold tracking-[-0.025em] text-balance text-foreground sm:text-4xl">{title}</h2>
      <p className="text-base text-pretty text-muted-foreground sm:text-lg">{description}</p>
    </Reveal>
  );
}
