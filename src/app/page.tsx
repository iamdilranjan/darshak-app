import Link from "next/link";
import {
  ArrowRightIcon,
  BellRingIcon,
  CalendarClockIcon,
  CheckIcon,
  DatabaseIcon,
  EyeIcon,
  FileDownIcon,
  KeyRoundIcon,
  LanguagesIcon,
  LockIcon,
  MapIcon,
  MergeIcon,
  MessageSquareIcon,
  MicIcon,
  PlayIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrendingUpIcon,
  UploadCloudIcon,
  WorkflowIcon,
} from "lucide-react";

import { BrandLogo } from "@/components/connectors/brand-logo";
import { ProductPreview } from "@/components/marketing/product-preview";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { IconBox, InsightCard, SoftBadge, TCard, TCardHeader, type Tone } from "@/components/marketing/template-ui";
import { Reveal } from "@/components/motion/reveal";
import { TypeOnce } from "@/components/motion/type-once";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

const integrations: { brand: string; name: string; kind: string }[] = [
  { brand: "upload", name: "Excel & CSV", kind: "File" },
  { brand: "gsheet", name: "Google Sheets", kind: "Live" },
  { brand: "tally", name: "Tally", kind: "Accounting" },
  { brand: "zoho_books", name: "Zoho Books", kind: "Accounting" },
  { brand: "shopify", name: "Shopify", kind: "Store" },
  { brand: "woocommerce", name: "WooCommerce", kind: "Store" },
  { brand: "razorpay", name: "Razorpay", kind: "Payments" },
  { brand: "google_analytics", name: "Google Analytics", kind: "Website" },
  { brand: "postgres", name: "PostgreSQL", kind: "Database" },
  { brand: "mysql", name: "MySQL", kind: "Database" },
];

const features: { icon: React.ComponentType; tone: Tone; tag: string; title: string; text: string }[] = [
  { icon: SparklesIcon, tone: "primary", tag: "AI", title: "Explains why numbers changed", text: "Ask “Revenue kyun gira?” and see which region, product or channel moved the total." },
  { icon: TrendingUpIcon, tone: "secondary", tag: "Report", title: "Instant report & forecast", text: "Summary, KPIs with change vs last month, charts and a 3-month forecast with a likely range." },
  { icon: WorkflowIcon, tone: "info", tag: "Automation", title: "Daily summaries & alerts", text: "Your numbers by email every morning, and an alert the moment sales drop." },
  { icon: MicIcon, tone: "indigo", tag: "AI", title: "Hindi, English, Hinglish", text: "Type or speak. Answers come with charts you can pin to the report." },
  { icon: MapIcon, tone: "teal", tag: "Charts", title: "20+ charts, India map", text: "Bars, trends, funnels, waterfalls, heatmaps and a state-wise map of India." },
  { icon: MergeIcon, tone: "success", tag: "Data", title: "Join two reports", text: "Sales + Products by Product ID — like VLOOKUP, for whole files." },
  { icon: CalendarClockIcon, tone: "secondary", tag: "Report", title: "Compare any period", text: "This month vs last, vs last year, or any date range. Save views you reuse." },
  { icon: MessageSquareIcon, tone: "info", tag: "Team", title: "Comments & roles", text: "@mention teammates on a chart. Owner, admin, member and view-only access." },
  { icon: FileDownIcon, tone: "primary", tag: "Share", title: "PDF, Excel & links", text: "Export any chart or report, or share a read-only link without the raw data." },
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

const heading = "text-[#1F2020]";
const body = "text-[#707070]";
const section = "mx-auto w-full max-w-6xl px-4 sm:px-6";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-[#F7F8F9]">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Sources />
        <Features />
        <HowItWorks />
        <AiSection />
        <Automations />
        <Pricing />
        <Security />
        <Faq />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}

function SectionTitle({ badge, tone = "primary", title, text, center = true }: { badge: string; tone?: Tone; title: string; text: string; center?: boolean }) {
  return (
    <Reveal className={cn("flex max-w-2xl flex-col gap-3", center ? "mx-auto items-center text-center" : "items-start")}>
      <SoftBadge tone={tone}>{badge}</SoftBadge>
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
          <SoftBadge tone="primary" className="animate-fade-up">
            <SparklesIcon className="size-3" />
            AI business analyst for Indian companies
          </SoftBadge>
          <h1 style={{ animationDelay: "80ms" }} className={cn("mt-5 animate-fade-up text-4xl leading-[1.12] font-bold tracking-tight sm:text-[46px]", heading)}>
            Know what changed in your business — <span className="text-[#E41F07]">and why</span>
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
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[5px] border border-[#E8E8E8] bg-[#F7F8F9] px-5 text-sm font-medium text-[#1F2020] transition-colors hover:bg-[#EEF2F6]"
            >
              <PlayIcon className="size-4 text-[#E41F07]" />
              See how it works
            </Link>
          </div>
          <div style={{ animationDelay: "320ms" }} className="mt-8 grid w-full max-w-md animate-fade-up grid-cols-3 divide-x divide-[#E2E8F0] rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9]">
            {[
              { v: "10", l: "data sources" },
              { v: "20+", l: "chart types" },
              { v: "₹ L / Cr", l: "Indian format" },
            ].map((s) => (
              <div key={s.l} className="px-3 py-2.5">
                <p className={cn("text-base font-bold", heading)}>{s.v}</p>
                <p className="text-xs text-[#707070]">{s.l}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ animationDelay: "200ms" }} className="animate-fade-up">
          <ProductPreview />
        </div>
      </div>
    </section>
  );
}

function Sources() {
  return (
    <section id="integrations" className="scroll-mt-16">
      <div className={cn(section, "py-16")}>
        <TCard>
          <TCardHeader
            title="Connect the data you already have"
            action={<SoftBadge tone="success">Live sync</SoftBadge>}
          />
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-5">
            {integrations.map((i, n) => (
              <Reveal key={i.name} delay={(n % 5) * 50} className="flex items-center gap-3 rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9] p-2.5">
                <BrandLogo brand={i.brand} size="sm" />
                <div className="min-w-0">
                  <p className={cn("truncate text-sm font-medium", heading)}>{i.name}</p>
                  <p className="text-[11px] text-[#9D9D9D]">{i.kind}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </TCard>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="scroll-mt-16 border-y border-[#E2E8F0] bg-white">
      <div className={cn(section, "py-20")}>
        <SectionTitle badge="Features" title="Everything you'd ask an analyst for" text="One screen per report: summary, KPIs, charts, and an AI that explains them." />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 80}>
              <InsightCard tone={f.tone}>
                <div className="flex items-start gap-3">
                  <IconBox tone={f.tone}>
                    <f.icon />
                  </IconBox>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={cn("text-[15px] font-semibold", heading)}>{f.title}</h3>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[#707070]">{f.text}</p>
                    <SoftBadge tone={f.tone} className="mt-3">
                      {f.tag}
                    </SoftBadge>
                  </div>
                </div>
              </InsightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps: { icon: React.ComponentType; tone: Tone; label: string; title: string; text: string; border: string }[] = [
    { icon: UploadCloudIcon, tone: "primary", label: "Step 1 · Add data", title: "Upload or connect", text: "Excel, Google Sheets, Tally, Shopify, Razorpay, Zoho or a database.", border: "border-l-[#E41F07]" },
    { icon: TrendingUpIcon, tone: "secondary", label: "Step 2 · Report", title: "Get the report in seconds", text: "Summary, KPIs, charts and a forecast — built automatically.", border: "border-l-[#FFA201]" },
    { icon: SparklesIcon, tone: "info", label: "Step 3 · Act", title: "Ask, automate, share", text: "Ask the AI, schedule summaries and alerts, share links or PDFs.", border: "border-l-[#2F80ED]" },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-16">
      <div className={cn(section, "grid items-center gap-12 py-20 lg:grid-cols-2")}>
        <SectionTitle
          center={false}
          badge="How it works"
          tone="info"
          title="From spreadsheet to decision in three steps"
          text="No setup and no data team. If you can open Excel, you can use Darshak. Most people see their first report in under a minute."
        />
        <div className="flex flex-col items-stretch">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 100} className="flex flex-col items-center">
              <div className={cn("w-full rounded-lg border border-l-[3px] border-[#E2E8F0] bg-white px-4 py-3.5 shadow-[0px_4px_74px_0px_rgba(208,208,208,0.25)]", s.border)}>
                <div className="flex items-start gap-3">
                  <IconBox tone={s.tone}>
                    <s.icon />
                  </IconBox>
                  <div>
                    <p className="text-[11px] font-medium tracking-wide text-[#9D9D9D] uppercase">{s.label}</p>
                    <p className={cn("text-[15px] font-semibold", heading)}>{s.title}</p>
                    <p className="mt-0.5 text-sm text-[#707070]">{s.text}</p>
                  </div>
                </div>
              </div>
              {i < steps.length - 1 && <span aria-hidden="true" className="h-6 w-px border-l border-dashed border-[#B5B5B5]" />}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function AiSection() {
  const drivers = [
    { g: "South", before: "₹6.2L", now: "₹4.6L", c: -1.6 },
    { g: "Bags", before: "₹3.1L", now: "₹2.2L", c: -0.9 },
    { g: "North", before: "₹4.0L", now: "₹3.7L", c: -0.3 },
    { g: "West", before: "₹5.5L", now: "₹5.9L", c: 0.4 },
  ];
  return (
    <section className="border-y border-[#E2E8F0] bg-white">
      <div className={cn(section, "grid items-center gap-12 py-20 lg:grid-cols-2")}>
        <Reveal>
          <TCard>
            <TCardHeader
              title={
                <span className="flex items-center gap-2">
                  <SparklesIcon className="size-4 text-[#E41F07]" />
                  Ask Darshak
                </span>
              }
              action={<SoftBadge tone="indigo">Hinglish</SoftBadge>}
            />
            <div className="flex flex-col gap-4 p-5">
              <div className="ml-auto flex max-w-xs items-center gap-2 rounded-[5px] bg-[#E41F07] px-3.5 py-2 text-sm text-white">
                <MicIcon className="size-3.5 shrink-0" />
                <TypeOnce text="March mein sales kyun giri?" delay={400} speed={40} />
              </div>
              <p className="min-h-[3lh] text-sm leading-relaxed text-[#1F2020]">
                <TypeOnce text="Sales fell ₹2.4L (−9%) from February. South and the Bags category explain most of the drop; West grew." delay={1600} speed={16}>
                  Sales fell <span className="font-semibold text-[#EF1E1E]">₹2.4L (−9%)</span> from February. <b>South</b> and the <b>Bags</b> category
                  explain most of the drop; West grew.
                </TypeOnce>
              </p>
              <div className="overflow-hidden rounded-[5px] border border-[#E2E8F0]">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-[#F7F8F9] text-[#1F2020]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Group</th>
                      <th className="px-3 py-2 font-semibold">Feb</th>
                      <th className="px-3 py-2 font-semibold">Mar</th>
                      <th className="px-3 py-2 text-right font-semibold">Change</th>
                    </tr>
                  </thead>
                  <tbody className="text-[#707070]">
                    {drivers.map((d) => (
                      <tr key={d.g} className="border-t border-[#E2E8F0]">
                        <td className="px-3 py-2 font-medium text-[#1F2020]">{d.g}</td>
                        <td className="px-3 py-2 tabular-nums">{d.before}</td>
                        <td className="px-3 py-2 tabular-nums">{d.now}</td>
                        <td className="px-3 py-2 text-right">
                          <SoftBadge tone={d.c < 0 ? "primary" : "success"}>
                            {d.c > 0 ? "+" : "−"}₹{Math.abs(d.c)}L
                          </SoftBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TCard>
        </Reveal>
        <div>
          <SectionTitle
            center={false}
            badge="AI analyst"
            tone="indigo"
            title="Ask why — get the reason, not just the number"
            text="Darshak runs real calculations on your data and shows its work, in English, Hindi or Hinglish — by typing or by voice."
          />
          <ul className="mt-8 flex flex-col gap-3 text-sm text-[#1F2020]">
            {[
              "Finds which region, product or channel moved your total",
              "“Build me a monthly review” creates the charts for you",
              "Ask across all your reports at once from Home",
              "Every chart shows the calculation behind it",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#e8f9e8] text-[#1ABE17]">
                  <CheckIcon className="size-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Automations() {
  const rows: { name: string; kind: "Summary" | "Alert"; when: string; to: string; status: "Active" | "Paused"; next: string }[] = [
    { name: "Sales — daily summary", kind: "Summary", when: "Every day, 9:00 AM", to: "3 people", status: "Active", next: "Tomorrow, 9:00 AM" },
    { name: "Revenue drop alert", kind: "Alert", when: "Drops 20% vs yesterday", to: "Owner", status: "Active", next: "Checks at 8:00 PM" },
    { name: "Weekly review", kind: "Summary", when: "Every Monday, 9:00 AM", to: "Team", status: "Active", next: "Mon, 3 Nov" },
    { name: "Low stock warning", kind: "Alert", when: "Stock below 50", to: "Warehouse", status: "Paused", next: "—" },
  ];
  return (
    <section id="automations" className="scroll-mt-16">
      <div className={cn(section, "py-20")}>
        <SectionTitle badge="Automations" tone="secondary" title="Your numbers come to you" text="Set it once. Darshak checks your data and emails your team — no need to open a dashboard." />
        <Reveal className="mt-12">
          <TCard>
            <TCardHeader title="Automations" action={<SoftBadge tone="success">4 running</SoftBadge>} />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-[#F7F8F9] text-[13px] text-[#1F2020]">
                  <tr>
                    {["Automation", "Type", "When", "Send to", "Status", "Next run"].map((h) => (
                      <th key={h} className="px-5 py-2.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-[#707070]">
                  {rows.map((r) => (
                    <tr key={r.name} className="border-t border-[#E2E8F0]">
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-2.5 font-medium text-[#1F2020]">
                          <IconBox tone={r.kind === "Alert" ? "secondary" : "info"} className="size-8">
                            {r.kind === "Alert" ? <BellRingIcon /> : <CalendarClockIcon />}
                          </IconBox>
                          {r.name}
                        </span>
                      </td>
                      <td className="px-5 py-3">{r.kind}</td>
                      <td className="px-5 py-3">{r.when}</td>
                      <td className="px-5 py-3">{r.to}</td>
                      <td className="px-5 py-3">
                        <SoftBadge tone={r.status === "Active" ? "success" : "warning"}>{r.status}</SoftBadge>
                      </td>
                      <td className="px-5 py-3">{r.next}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TCard>
        </Reveal>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-16 border-y border-[#E2E8F0] bg-white">
      <div className={cn(section, "py-20")}>
        <SectionTitle badge="Pricing" tone="success" title="Simple plans for every stage" text="Per workspace, billed monthly. Prices exclude GST. Start free — no card needed." />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {Object.values(PLANS).map((p, i) => {
            const pro = p.id === "pro";
            return (
              <Reveal key={p.id} delay={i * 80}>
                <TCard className={cn("flex h-full flex-col", pro && "border-t-[3px] border-t-[#E41F07]")}>
                  <div className="border-b border-[#E2E8F0] px-6 py-5">
                    <div className="flex items-center justify-between">
                      <h3 className={cn("text-lg font-semibold", heading)}>{p.name}</h3>
                      {pro && <SoftBadge tone="primary">Most popular</SoftBadge>}
                    </div>
                    <p className="mt-1 text-sm text-[#707070]">{p.blurb}</p>
                    <p className={cn("mt-4 text-[34px] font-bold tracking-tight", heading)}>
                      {p.price}
                      <span className="text-sm font-normal text-[#707070]"> / month</span>
                    </p>
                  </div>
                  <ul className="flex flex-1 flex-col gap-2.5 px-6 py-5 text-sm text-[#1F2020]">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#1ABE17]" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="px-6 pb-6">
                    <Link
                      href="/login"
                      className={cn(
                        "inline-flex h-10 w-full items-center justify-center rounded-[5px] text-sm font-medium transition-colors",
                        pro ? "bg-[#E41F07] text-white hover:bg-[#c11a06]" : "border border-[#E8E8E8] bg-[#F7F8F9] text-[#1F2020] hover:bg-[#EEF2F6]",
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
  const items: { icon: React.ComponentType; tone: Tone; title: string; text: string }[] = [
    { icon: ShieldCheckIcon, tone: "success", title: "Workspace isolation", text: "Row-level security keeps every workspace's data separate." },
    { icon: LockIcon, tone: "indigo", title: "Encrypted keys", text: "Database passwords and app keys are encrypted, never shown again." },
    { icon: EyeIcon, tone: "info", title: "Read-only connections", text: "Darshak only reads from your apps and databases." },
    { icon: KeyRoundIcon, tone: "secondary", title: "Roles that fit", text: "Owner, admin, member and view-only access." },
    { icon: LanguagesIcon, tone: "teal", title: "Made for India", text: "₹, lakh & crore, Indian financial year, Hindi answers." },
    { icon: DatabaseIcon, tone: "primary", title: "Your data stays yours", text: "Delete any report anytime. Never used to train AI." },
  ];
  return (
    <section id="security" className="scroll-mt-16">
      <div className={cn(section, "py-20")}>
        <SectionTitle badge="Security & trust" tone="success" title="Built to be trusted with real business data" text="Security from day one, so you can bring your actual numbers with confidence." />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((s, i) => (
            <Reveal key={s.title} delay={(i % 3) * 80}>
              <TCard className="flex h-full items-start gap-3 p-5">
                <IconBox tone={s.tone}>
                  <s.icon />
                </IconBox>
                <div>
                  <h3 className={cn("text-[15px] font-semibold", heading)}>{s.title}</h3>
                  <p className="mt-1 text-sm text-[#707070]">{s.text}</p>
                </div>
              </TCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t border-[#E2E8F0] bg-white">
      <div className={cn(section, "grid gap-10 py-20 lg:grid-cols-[1fr_1.5fr]")}>
        <SectionTitle center={false} badge="FAQ" tone="info" title="Questions, answered" text="Can't find what you're looking for? Write to us and we'll reply within a day." />
        <TCard className="px-5">
          <Accordion className="w-full">
            {faqs.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="py-4 text-left text-[15px] font-medium text-[#1F2020]">{f.q}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-[#707070]">{f.a}</AccordionContent>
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
          <div className="flex flex-col items-start justify-between gap-6 rounded-[5px] border border-[#E41F07]/25 bg-[#fce9e6] px-6 py-8 sm:px-10 md:flex-row md:items-center">
            <div>
              <h2 className={cn("text-2xl font-bold tracking-tight sm:text-[28px]", heading)}>Start understanding your business today</h2>
              <p className="mt-1.5 text-sm text-[#707070]">Free workspace in under a minute. No credit card, no setup, no data team.</p>
            </div>
            <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 shrink-0 rounded-[5px] px-6")}>
              Get started free
              <ArrowRightIcon />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
