import Link from "next/link";
import {
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  CheckIcon,
  LandmarkIcon,
  PlayIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  UsersIcon,
} from "lucide-react";

import { BrandLogo } from "@/components/connectors/brand-logo";
import { FeatureTabs } from "@/components/marketing/feature-tabs";
import { ProductPreview } from "@/components/marketing/product-preview";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { IconBox, TCard, TCardHeader } from "@/components/marketing/template-ui";
import { Reveal } from "@/components/motion/reveal";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

// Sources grouped the way a business thinks about them.
const integrationGroups: { group: string; items: { brand: string; name: string }[] }[] = [
  { group: "Files and sheets", items: [{ brand: "upload", name: "Excel & CSV" }, { brand: "gsheet", name: "Google Sheets" }] },
  { group: "Accounting", items: [{ brand: "tally", name: "Tally" }, { brand: "zoho_books", name: "Zoho Books" }] },
  {
    group: "Sales and payments",
    items: [
      { brand: "shopify", name: "Shopify" },
      { brand: "woocommerce", name: "WooCommerce" },
      { brand: "razorpay", name: "Razorpay" },
    ],
  },
  { group: "Website", items: [{ brand: "google_analytics", name: "Google Analytics" }] },
  { group: "Databases", items: [{ brand: "postgres", name: "PostgreSQL" }, { brand: "mysql", name: "MySQL" }] },
];


const audiences = [
  {
    icon: BriefcaseBusinessIcon,
    who: "Founders and owners",
    ask: "Why is profit down this month?",
    get: "A morning summary of what moved, and the one or two reasons behind it.",
  },
  {
    icon: LandmarkIcon,
    who: "Finance and accounts",
    ask: "Which customers are overdue more than 60 days?",
    get: "Tally and Zoho Books numbers as clean reports, in lakhs and crores.",
  },
  {
    icon: ShoppingBagIcon,
    who: "D2C and online sellers",
    ask: "Kaunsa product sabse zyada return ho raha hai?",
    get: "Shopify, WooCommerce and Razorpay in one place, with alerts when sales dip.",
  },
  {
    icon: UsersIcon,
    who: "Sales and operations teams",
    ask: "Compare regions this quarter vs last quarter",
    get: "One shared report for the team, with comments and a link for clients.",
  },
];

const faqs = [
  { q: "Do I need to know SQL, formulas or coding?", a: "No. Add your data and ask in plain English, Hindi or Hinglish. Every chart shows the calculation behind it, so you can check it." },
  {
    q: "Which data can I connect?",
    a: "Excel, CSV and JSON files; Google Sheets (pick the tabs); PostgreSQL and MySQL; and Shopify, WooCommerce, Razorpay, Zoho Books, Google Analytics and Tally. Connected reports refresh on their own.",
  },
  { q: "Does it work with Tally?", a: "Yes. Connect TallyPrime to pull vouchers and ledgers, or export any Tally report to Excel and upload it — or email it to your report's address." },
  { q: "Can reports come to my email automatically?", a: "Yes. Automations send a summary with KPIs and an AI note daily, weekly or monthly, and alerts when a number crosses a limit or moves sharply." },
  {
    q: "Is my data safe?",
    a: "Each workspace is isolated at the database level, keys are encrypted, connections are read-only, and shared links show only the charts you chose — never the raw file.",
  },
  {
    q: "How much does it cost?",
    a: `Start free with ${PLANS.free.limits.reports} reports. Pro is ${PLANS.pro.price}/month and Business ${PLANS.business.price}/month per workspace. Your own AI key removes the daily AI limit on any plan.`,
  },
];

const heading = "text-[#0F172A]";
const body = "text-[#64748B]";
const section = "mx-auto w-full max-w-6xl px-4 sm:px-6";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-[#F8FAFC]">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Sources />
        <Audiences />
        <Features />
        <HowItWorks />
        <Pricing />
        <Security />
        <Faq />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}

function SectionTitle({ title, text, center = true }: { title: string; text: string; center?: boolean }) {
  return (
    <Reveal className={cn("flex max-w-2xl flex-col gap-3", center ? "mx-auto items-center text-center" : "items-start")}>
      <h2 className={cn("text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>{title}</h2>
      <p className={cn("text-[15px] leading-relaxed", body)}>{text}</p>
    </Reveal>
  );
}

function Hero() {
  return (
    <section className="border-b border-[#E2E8F0] bg-white">
      <div className={cn(section, "grid items-center gap-12 py-14 lg:grid-cols-[1fr_1.15fr] lg:py-20")}>
        <div className="flex flex-col items-start">
          <h1 style={{ animationDelay: "80ms" }} className={cn("animate-fade-up text-4xl leading-[1.12] font-bold tracking-tight sm:text-[46px]", heading)}>
            Know what changed in your business — <span className="text-[#3538CD] underline decoration-[#3538CD]/25 decoration-[6px] underline-offset-[10px]">and why</span>
          </h1>
          <p style={{ animationDelay: "160ms" }} className={cn("mt-5 max-w-lg animate-fade-up text-base leading-relaxed", body)}>
            Connect Excel, Tally, Shopify or your database. Darshak builds the report, explains every change in plain language, and sends
            your team a summary every morning.
          </p>
          <div style={{ animationDelay: "240ms" }} className="mt-8 flex w-full animate-fade-up flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-[5px] px-5")}>
              Start free
              <ArrowRightIcon />
            </Link>
            <Link
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[5px] border border-[#E2E8F0] bg-[#F8FAFC] px-5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9]"
            >
              <PlayIcon className="size-4 text-[#3538CD]" />
              See how it works
            </Link>
          </div>
          <ul style={{ animationDelay: "280ms" }} className="mt-4 flex animate-fade-up flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[#64748B]">
            {["Free plan, no credit card", "Ready in 2 minutes", "English, Hindi or Hinglish"].map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <CheckIcon className="size-3.5 text-[#3538CD]" />
                {s}
              </li>
            ))}
          </ul>
          <div style={{ animationDelay: "320ms" }} className="mt-8 grid w-full max-w-md animate-fade-up grid-cols-3 divide-x divide-[#E2E8F0] rounded-[5px] border border-[#E2E8F0] bg-[#F8FAFC]">
            {[
              { v: "10", l: "data sources" },
              { v: "20+", l: "chart types" },
              { v: "₹ L / Cr", l: "Indian format" },
            ].map((s) => (
              <div key={s.l} className="px-3 py-2.5">
                <p className={cn("text-base font-bold", heading)}>{s.v}</p>
                <p className="text-xs text-[#64748B]">{s.l}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ animationDelay: "200ms" }} className="relative animate-fade-up">
          <div
            aria-hidden="true"
            className="absolute -inset-4 rounded-[10px] bg-[#F3F4FC] [background-image:radial-gradient(rgba(53,56,205,0.16)_1px,transparent_1px)] [background-size:16px_16px] sm:-inset-6"
          />
          <div className="relative">
            <ProductPreview />
          </div>
        </div>
      </div>
    </section>
  );
}

function Sources() {
  return (
    <section id="integrations" className="scroll-mt-16">
      <div className={cn(section, "grid items-center gap-10 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14")}>
        <Reveal className="flex flex-col items-start">
          <p className="text-xs font-semibold tracking-wide text-[#3538CD] uppercase">Integrations</p>
          <h2 className={cn("mt-2 text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>
            Works with the tools you already use
          </h2>
          <p className={cn("mt-3 text-[15px] leading-relaxed", body)}>
            Upload a file once, or connect a source and your reports refresh on their own. No exports, no copy-paste.
          </p>
          <ul className="mt-6 flex flex-col gap-2.5 text-sm text-[#334155]">
            {[
              "Connected reports refresh every hour",
              "Read-only access: Darshak never changes your data",
              "Email a file to a report's address to update it",
            ].map((s) => (
              <li key={s} className="flex items-start gap-2">
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#3538CD]" />
                {s}
              </li>
            ))}
          </ul>
        </Reveal>

        <TCard className="divide-y divide-[#E2E8F0]">
          {integrationGroups.map((g, n) => (
            <Reveal key={g.group} delay={n * 60} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
              <p className="w-32 shrink-0 text-xs font-medium text-[#64748B]">{g.group}</p>
              <div className="flex flex-wrap gap-2">
                {g.items.map((i) => (
                  <span
                    key={i.name}
                    className={cn("inline-flex items-center gap-2 rounded-[5px] border border-[#E2E8F0] bg-white py-1 pr-3 pl-1 text-sm font-medium", heading)}
                  >
                    <BrandLogo brand={i.brand} size="sm" className="size-7 border-0 [&_svg]:size-[18px]" />
                    {i.name}
                  </span>
                ))}
              </div>
            </Reveal>
          ))}
        </TCard>
      </div>
    </section>
  );
}

function Audiences() {
  return (
    <section aria-labelledby="audiences-title" className="pb-16">
      <div className={section}>
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 id="audiences-title" className={cn("text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>
            Built for people who run the business, not data teams
          </h2>
          <p className={cn("text-[15px] leading-relaxed", body)}>Ask the question you already have. Darshak does the spreadsheet work.</p>
        </div>
        {/* Each row reads as a short conversation: who asks, what they ask, what they get. */}
        <TCard className="mt-8 overflow-hidden">
          <div className="hidden grid-cols-[220px_1fr_1fr] gap-6 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5 text-xs font-medium text-[#64748B] md:grid">
            <span>Who</span>
            <span>They ask</span>
            <span>Darshak gives them</span>
          </div>
          <ul className="divide-y divide-[#E2E8F0]">
            {audiences.map((a, i) => (
              <li key={a.who}>
                <Reveal delay={i * 60} className="grid gap-3 px-5 py-4 md:grid-cols-[220px_1fr_1fr] md:items-center md:gap-6">
                  <div className="flex items-center gap-3">
                    <IconBox>
                      <a.icon />
                    </IconBox>
                    <h3 className={cn("text-[15px] font-semibold", heading)}>{a.who}</h3>
                  </div>
                  <p className="w-fit max-w-full rounded-[10px] rounded-bl-[2px] bg-[#EAEDF7] px-3.5 py-2 text-[14px] text-[#26289A]">
                    {a.ask}
                  </p>
                  <p className={cn("flex items-start gap-2 text-[14px] leading-relaxed", body)}>
                    <ArrowRightIcon className="mt-1 size-3.5 shrink-0 text-[#3538CD]" />
                    {a.get}
                  </p>
                </Reveal>
              </li>
            ))}
          </ul>
        </TCard>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="scroll-mt-16 border-y border-[#E2E8F0] bg-white">
      <div className={cn(section, "py-20")}>
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className={cn("text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>Everything you&apos;d ask an analyst for</h2>
          <p className={cn("text-[15px] leading-relaxed", body)}>Scroll to see each part the way it looks in Darshak.</p>
        </div>
        <div className="mt-6 lg:mt-0">
          <FeatureTabs />
        </div>
        <AlsoIncluded />
      </div>
    </section>
  );
}

// Each extra shown as a tiny piece of the real UI rather than an icon.
function AlsoIncluded() {
  const chip = "inline-flex items-center gap-1.5 rounded-[5px] border border-[#E2E8F0] bg-white px-2 py-1 text-xs text-[#0F172A] shadow-[0px_1px_2px_rgba(16,24,40,0.05)]";
  const items: { title: string; text: string; demo: React.ReactNode }[] = [
    {
      title: "Hindi, English, Hinglish",
      text: "Type or speak your question.",
      demo: <span className={chip}>&ldquo;पिछले हफ्ते की बिक्री?&rdquo;</span>,
    },
    {
      title: "20+ charts and an India map",
      text: "Funnels, waterfalls, heatmaps, state-wise maps.",
      demo: (
        <span className="flex h-7 items-end gap-1" aria-hidden="true">
          {[40, 65, 50, 85, 60, 100].map((h, i) => (
            <span key={i} className={cn("w-2.5 rounded-t-[2px]", i === 5 ? "bg-[#3538CD]" : "bg-[#CBD5E1]")} style={{ height: `${h}%` }} />
          ))}
        </span>
      ),
    },
    {
      title: "Join two reports",
      text: "Sales + Products, matched by Product ID.",
      demo: (
        <span className="flex items-center gap-1.5 text-xs">
          <span className={chip}>Sales</span>
          <span className="text-[#7C8698]">+ Product ID +</span>
          <span className={chip}>Products</span>
        </span>
      ),
    },
    {
      title: "Compare any period",
      text: "vs last month, last year or any date range.",
      demo: (
        <span className={chip}>
          Mar vs Feb <b className="text-[#139411]">▲ 12.4%</b>
        </span>
      ),
    },
    {
      title: "Comments and roles",
      text: "@mention teammates; view-only access for clients.",
      demo: (
        <span className={chip}>
          <b className="text-[#3538CD]">@Rahul</b> why the dip in March?
        </span>
      ),
    },
    {
      title: "Ask across all reports",
      text: "One question, answered from every report.",
      demo: (
        <span className={chip}>
          Searching <b>8 reports</b>
          <span className="flex gap-0.5" aria-hidden="true">
            <span className="size-1 rounded-full bg-[#7C8698]" />
            <span className="size-1 rounded-full bg-[#7C8698]" />
            <span className="size-1 rounded-full bg-[#7C8698]" />
          </span>
        </span>
      ),
    },
  ];
  return (
    <div className="mt-20">
      <h3 className={cn("text-xl font-semibold", heading)}>Also included in every plan</h3>
      <TCard className="mt-5 grid overflow-hidden sm:grid-cols-2 lg:grid-cols-3">
        {items.map((m, i) => (
          <div
            key={m.title}
            className={cn(
              "flex flex-col border-[#E2E8F0] p-6",
              // Inner grid lines only.
              i > 0 && "border-t sm:border-t-0",
              i >= 2 && "sm:border-t lg:border-t-0",
              i >= 3 && "lg:border-t",
              i % 2 === 1 && "sm:border-l lg:border-l-0",
              i % 3 !== 0 && "lg:border-l",
            )}
          >
            <div className="flex h-9 items-center">{m.demo}</div>
            <p className={cn("mt-4 text-[15px] font-semibold", heading)}>{m.title}</p>
            <p className="mt-1 text-sm text-[#64748B]">{m.text}</p>
          </div>
        ))}
      </TCard>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { n: "1", title: "Add your data", text: "Upload Excel or CSV, or connect Google Sheets, Tally, Shopify, Razorpay, Zoho or a database.", proof: "sales_2026.xlsx · 12,480 rows" },
    { n: "2", title: "Get the report", text: "Summary, KPIs with change, charts and a forecast are built for you — no setup.", proof: "Report ready in 6 seconds" },
    { n: "3", title: "Ask, automate, share", text: "Ask the AI, schedule summaries and alerts, share a link or a PDF with your team.", proof: "Summary emailed · 9:00 AM" },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-16">
      <div className={cn(section, "py-20")}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className={cn("text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>From spreadsheet to decision in three steps</h2>
            <p className={cn("mt-3 text-[15px] leading-relaxed", body)}>No setup and no data team. If you can open Excel, you can use Darshak.</p>
          </div>
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3538CD] hover:underline">
            Try it with your data
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
        <TCard className="mt-10 grid divide-y divide-[#E2E8F0] md:grid-cols-3 md:divide-x md:divide-y-0">
          {steps.map((s) => (
            <div key={s.n} className="flex flex-col p-6 sm:p-7">
              <span className="text-[44px] leading-none font-bold text-[#C9CBF2] tabular-nums">{s.n}</span>
              <h3 className={cn("mt-5 text-lg font-semibold", heading)}>{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">{s.text}</p>
              <p className="mt-6 flex items-center gap-2 border-t border-dashed border-[#E2E8F0] pt-4 text-[13px] text-[#0F172A]">
                <CheckIcon className="size-4 shrink-0 text-[#139411]" />
                {s.proof}
              </p>
            </div>
          ))}
        </TCard>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-16 border-y border-[#E2E8F0] bg-white">
      <div className={cn(section, "py-20")}>
        <SectionTitle title="Simple plans for every stage" text="Per workspace, billed monthly. Prices exclude GST. Start free — no card needed." />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {Object.values(PLANS).map((p, i) => {
            const pro = p.id === "pro";
            return (
              <Reveal key={p.id} delay={i * 80}>
                <TCard className={cn("flex h-full flex-col", pro && "border-[#0F172A] ring-1 ring-[#0F172A]")}>
                  <div className="border-b border-[#E2E8F0] px-6 py-5">
                    <div className="flex items-center justify-between">
                      <h3 className={cn("text-lg font-semibold", heading)}>{p.name}</h3>
                      {pro && <span className="rounded-[5px] bg-[#0F172A] px-2 py-0.5 text-[11px] font-medium text-white">Most popular</span>}
                    </div>
                    <p className="mt-1 text-sm text-[#64748B]">{p.blurb}</p>
                    <p className={cn("mt-4 text-[34px] font-bold tracking-tight", heading)}>
                      {p.price}
                      <span className="text-sm font-normal text-[#64748B]"> / month</span>
                    </p>
                  </div>
                  <ul className="flex flex-1 flex-col gap-2.5 px-6 py-5 text-sm text-[#0F172A]">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#0F172A]" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="px-6 pb-6">
                    <Link
                      href="/login"
                      className={cn(
                        "inline-flex h-10 w-full items-center justify-center rounded-[5px] text-sm font-medium transition-colors",
                        pro ? "bg-[#3538CD] text-white hover:bg-[#2A2DA8]" : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#F1F5F9]",
                      )}
                    >
                      {p.id === "free" ? "Start free" : `Choose ${p.name}`}
                    </Link>
                  </div>
                </TCard>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Security() {
  const rows: { label: string; detail: string; value: string; good?: boolean }[] = [
    { label: "Workspace isolation", detail: "Row-level security in the database", value: "Enabled", good: true },
    { label: "Passwords & app keys", detail: "Encrypted on the server, never shown again", value: "AES-256", good: true },
    { label: "Access to your apps & databases", detail: "Darshak never writes or deletes", value: "Read-only", good: true },
    { label: "Shared links", detail: "KPIs and charts only, never the raw file", value: "Charts only", good: true },
    { label: "Who can see what", detail: "Owner, admin, member and viewer", value: "4 roles" },
    { label: "AI training on your data", detail: "Your business data stays yours", value: "Never", good: true },
  ];
  return (
    <section id="security" className="scroll-mt-16">
      <div className={cn(section, "grid items-center gap-12 py-20 lg:grid-cols-[1fr_1.2fr]")}>
        <Reveal>
          <h2 className={cn("text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]", heading)}>Built to be trusted with real business data</h2>
          <p className={cn("mt-3 text-[15px] leading-relaxed", body)}>
            Bring your actual sales, ledgers and payments. Every workspace is sealed off from every other, and you decide who sees what.
          </p>
          <ul className="mt-6 flex flex-col gap-2.5 text-sm text-[#0F172A]">
            {["Delete any report and its file goes with it", "Hosted on trusted cloud infrastructure", "Written for India's DPDP Act, 2023"].map((t) => (
              <li key={t} className="flex items-start gap-2.5">
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#0F172A]" />
                {t}
              </li>
            ))}
          </ul>
          <Link href="/privacy" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#3538CD] hover:underline">
            Read the privacy policy
            <ArrowRightIcon className="size-4" />
          </Link>
        </Reveal>

        <Reveal delay={100}>
          <TCard>
            <TCardHeader
              title={
                <span className="flex items-center gap-2">
                  <ShieldCheckIcon className="size-4 text-[#0F172A]" />
                  Data protection
                </span>
              }
              action={<span className="text-xs text-[#7C8698]">Every workspace</span>}
            />
            <ul className="divide-y divide-[#E2E8F0]">
              {rows.map((r) => (
                <li key={r.label} className="flex items-center gap-4 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm font-medium", heading)}>{r.label}</p>
                    <p className="text-xs text-[#64748B]">{r.detail}</p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-[5px] border px-2 py-1 text-xs font-medium",
                      r.good ? "border-[#1ABE17]/25 bg-[#e8f9e8] text-[#139411]" : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]",
                    )}
                  >
                    {r.good && <CheckIcon className="size-3" />}
                    {r.value}
                  </span>
                </li>
              ))}
            </ul>
          </TCard>
        </Reveal>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t border-[#E2E8F0] bg-white">
      <div className={cn(section, "grid gap-10 py-20 lg:grid-cols-[1fr_1.5fr]")}>
        <SectionTitle center={false} title="Questions, answered" text="Can't find what you're looking for? Write to us and we'll reply within a day." />
        <TCard className="px-5">
          <Accordion className="w-full">
            {faqs.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="py-4 text-left text-[15px] font-medium text-[#0F172A]">{f.q}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-[#64748B]">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TCard>
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section className="border-t border-[#E2E8F0]">
      <div className={cn(section, "py-16")}>
        <Reveal>
          <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[8px] bg-[#3538CD] px-6 py-10 text-white sm:px-10 md:flex-row md:items-center">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 w-1/2 [background-image:radial-gradient(rgba(255,255,255,0.18)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(90deg,transparent,#000)]"
            />
            <div className="relative">
              <h2 className="text-2xl font-bold tracking-tight sm:text-[30px]">Start understanding your business today</h2>
              <p className="mt-1.5 text-sm text-white/80">Free workspace in under a minute. No credit card, no setup, no data team.</p>
            </div>
            <Link href="/login" className="relative inline-flex h-11 shrink-0 items-center gap-2 rounded-[5px] bg-white px-6 text-sm font-semibold text-[#3538CD] transition-colors hover:bg-[#F3F4FC]">
              Get started free
              <ArrowRightIcon />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
