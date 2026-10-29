import Link from "next/link";
import {
  ArrowRightIcon,
  BarChart3Icon,
  BrainCircuitIcon,
  CheckIcon,
  DatabaseZapIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  LockIcon,
  MessagesSquareIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UploadCloudIcon,
  UsersIcon,
  WandSparklesIcon,
} from "lucide-react";

import { IconTile, type IconTone } from "@/components/icon-tile";
import { ProductPreview } from "@/components/marketing/product-preview";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { Reveal } from "@/components/motion/reveal";
import { TypeOnce } from "@/components/motion/type-once";
import { Typewriter } from "@/components/motion/typewriter";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Item = { icon: React.ComponentType<{ className?: string }>; tone: IconTone; title: string; description: string };

const steps: Item[] = [
  {
    icon: UploadCloudIcon,
    tone: "primary",
    title: "Upload your data",
    description: "Drop in a CSV, Excel or JSON file. Darshak detects columns, types and quality issues automatically.",
  },
  {
    icon: BrainCircuitIcon,
    tone: "secondary",
    title: "Get instant analysis",
    description: "Trends, outliers, correlations and key metrics are surfaced in seconds, with plain-language summaries.",
  },
  {
    icon: MessagesSquareIcon,
    tone: "info",
    title: "Ask and share",
    description: "Ask questions in plain English, pin answers to dashboards and share reports with your team.",
  },
];

const features: Item[] = [
  {
    icon: FileSpreadsheetIcon,
    tone: "teal",
    title: "Works with your files",
    description: "CSV, Excel and JSON with automatic schema detection, cleaning and preview.",
  },
  {
    icon: WandSparklesIcon,
    tone: "primary",
    title: "AI insights",
    description: "Trends, anomalies and recommendations, explained the way an analyst would.",
  },
  {
    icon: LayoutDashboardIcon,
    tone: "indigo",
    title: "Your dashboards, your way",
    description: "Drag-and-drop layouts, custom charts and colors for the view your team needs.",
  },
  {
    icon: BarChart3Icon,
    tone: "secondary",
    title: "Custom metrics",
    description: "Define formulas like Profit or Margin % once and reuse them everywhere.",
  },
  {
    icon: UsersIcon,
    tone: "info",
    title: "Built for teams",
    description: "Workspaces, roles and invites so everyone works from the same numbers.",
  },
  {
    icon: FileTextIcon,
    tone: "success",
    title: "Reports in one click",
    description: "Export polished PDF reports and share read-only links with stakeholders.",
  },
];

const security: Item[] = [
  {
    icon: ShieldCheckIcon,
    tone: "success",
    title: "Workspace isolation",
    description: "Row-level security at the database layer keeps every workspace's data separate.",
  },
  {
    icon: LockIcon,
    tone: "indigo",
    title: "Encrypted everywhere",
    description: "Data is encrypted in transit and at rest on trusted cloud infrastructure.",
  },
  {
    icon: KeyRoundIcon,
    tone: "secondary",
    title: "Role-based access",
    description: "Owners, admins and members. Control who can see and change what.",
  },
  {
    icon: Trash2Icon,
    tone: "primary",
    title: "You stay in control",
    description: "Your data is yours. Delete any dataset or your whole workspace at any time.",
  },
];

const faqs = [
  {
    q: "Do I need to know SQL or coding?",
    a: "No. Upload a file and ask questions in plain English. Darshak writes the queries for you and shows them if you want to check the logic.",
  },
  {
    q: "Which file types are supported?",
    a: "CSV, Excel (.xlsx, .xls) and JSON today. Direct connections to databases and Google Sheets are on the roadmap.",
  },
  {
    q: "Is my data safe?",
    a: "Each workspace is isolated at the database level, data is encrypted in transit and at rest, and only members you invite can access it. The AI only sees the parts of your data needed to answer a question.",
  },
  {
    q: "Can I use Darshak with my team?",
    a: "Yes. Create a workspace, invite teammates and assign roles. Everyone works from the same datasets and dashboards.",
  },
  {
    q: "How much does it cost?",
    a: "Darshak is free while in early access. Paid plans with higher limits and team features will be announced before launch.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-card">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:py-24">
            <div className="flex flex-col items-start">
              <span className="animate-fade-up rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                Early access · Free to use
              </span>
              <h1
                style={{ animationDelay: "100ms" }}
                className="mt-5 animate-fade-up text-4xl leading-[1.1] font-bold tracking-tight text-foreground sm:text-5xl"
              >
                Your business data,{" "}
                <Typewriter
                  className="block min-h-[2.2em] text-primary sm:min-h-[1.1em]"
                  phrases={["explained in seconds", "turned into charts", "ready for questions", "made simple"]}
                />
              </h1>
              <p
                style={{ animationDelay: "200ms" }}
                className="mt-5 max-w-lg animate-fade-up text-base leading-relaxed text-muted-foreground"
              >
                Upload a spreadsheet and Darshak finds the trends, builds the charts and answers your questions in
                plain English. No SQL, no code, no waiting on a data team.
              </p>
              <div
                style={{ animationDelay: "300ms" }}
                className="mt-8 flex w-full animate-fade-up flex-col gap-3 sm:w-auto sm:flex-row"
              >
                <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}>
                  Start for free
                  <ArrowRightIcon />
                </Link>
                <Link
                  href="#how-it-works"
                  className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-5 text-sm")}
                >
                  See how it works
                </Link>
              </div>
              <ul
                style={{ animationDelay: "400ms" }}
                className="mt-8 flex animate-fade-up flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:gap-5"
              >
                {["No credit card", "CSV, Excel & JSON", "Your data stays private"].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <CheckIcon className="size-4 text-[#179F14]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div style={{ animationDelay: "250ms" }} className="animate-fade-up">
              <ProductPreview />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-16">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
            <SectionHeading
              eyebrow="How it works"
              title="From raw data to decisions in three steps"
              description="No setup and no data team required. If you can open a spreadsheet, you can use Darshak."
            />
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {steps.map((step, i) => (
                <Reveal key={step.title} delay={i * 120} className="rounded-md border border-border bg-card p-6 shadow-card">
                  <div className="flex items-center justify-between">
                    <IconTile icon={step.icon} tone={step.tone} />
                    <span className="text-xs font-medium text-muted-foreground">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-16 border-y border-border bg-card">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
            <SectionHeading
              eyebrow="Features"
              title="Everything you need to understand your business"
              description="Powerful analysis under the hood and a simple experience on top, customizable to how your team works."
            />
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, i) => (
                <Reveal
                  key={feature.title}
                  delay={(i % 3) * 120}
                  className="flex gap-4 rounded-md border border-border bg-card p-5 hover:shadow-card-lg"
                >
                  <IconTile icon={feature.icon} tone={feature.tone} />
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{feature.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Chat showcase */}
        <section>
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
            <div>
              <SectionHeading
                align="left"
                eyebrow="Chat with your data"
                title="Ask a question. Get an answer you can trust."
                description="Darshak turns your question into a precise query, runs it on your data and answers with numbers and a chart. It shows its work, so you can verify every result."
              />
              <ul className="mt-8 flex flex-col gap-3 text-sm text-foreground">
                {[
                  "Answers grounded in your actual data, not guesses",
                  "See the exact query behind every answer",
                  "Pin any answer to a dashboard in one click",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E8F9E8] text-[#179F14]">
                      <CheckIcon className="size-3" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <Reveal className="flex flex-col gap-4 rounded-md border border-border bg-card p-5 shadow-card-lg">
              <div className="ml-auto max-w-xs rounded-md bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                <TypeOnce text="Compare Q1 vs Q2 revenue by category" delay={500} speed={35} />
              </div>
              <div className="flex flex-col gap-4 rounded-md bg-muted p-4">
                <p className="min-h-[2lh] text-sm leading-relaxed text-foreground">
                  <TypeOnce
                    text="Q2 revenue was up 14% overall. Electronics led the growth, while Home & Kitchen dipped slightly."
                    delay={2000}
                    speed={18}
                  >
                    Q2 revenue was up <span className="font-semibold">14%</span> overall. Electronics led the growth,
                    while Home &amp; Kitchen dipped slightly.
                  </TypeOnce>
                </p>
                <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-4">
                  {[
                    { c: "Electronics", q1: 62, q2: 84 },
                    { c: "Fashion", q1: 48, q2: 55 },
                    { c: "Home & Kitchen", q1: 40, q2: 37 },
                  ].map((row) => (
                    <div key={row.c} className="grid grid-cols-[110px_1fr] items-center gap-3 text-xs">
                      <span className="text-muted-foreground">{row.c}</span>
                      <div className="flex flex-col gap-1">
                        <div
                          className="h-2 origin-left animate-[grow-x_1s_cubic-bezier(0.22,1,0.36,1)_both] rounded-sm bg-[#FFA201]"
                          style={{ width: `${row.q1}%`, animationDelay: "4s" }}
                        />
                        <div
                          className="h-2 origin-left animate-[grow-x_1s_cubic-bezier(0.22,1,0.36,1)_both] rounded-sm bg-primary"
                          style={{ width: `${row.q2}%`, animationDelay: "4.2s" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-sm bg-[#FFA201]" /> Q1
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-sm bg-primary" /> Q2
                  </span>
                  <span className="ml-auto flex items-center gap-1.5">
                    <DatabaseZapIcon className="size-3" /> Query on 12,480 rows
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="scroll-mt-16 border-y border-border bg-card">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
            <SectionHeading
              eyebrow="Security"
              title="Your data stays yours"
              description="Built on a secure foundation from day one, so you can bring real business data with confidence."
            />
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {security.map((item, i) => (
                <Reveal key={item.title} delay={i * 100} className="rounded-md border border-border bg-background p-5">
                  <IconTile icon={item.icon} tone={item.tone} />
                  <h3 className="mt-4 text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
            <SectionHeading
              align="left"
              eyebrow="FAQ"
              title="Questions, answered"
              description="Can't find what you're looking for? Reach out and we'll get back to you."
            />
            <div className="rounded-md border border-border bg-card px-5 shadow-card">
              <Accordion className="w-full">
                {faqs.map((faq) => (
                  <AccordionItem key={faq.q} value={faq.q}>
                    <AccordionTrigger className="py-4 text-left text-sm font-medium">{faq.q}</AccordionTrigger>
                    <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{faq.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 pb-20 sm:px-6">
          <Reveal className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 rounded-lg bg-[#0A0C0C] px-6 py-10 text-white sm:px-10 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Start understanding your data today</h2>
              <p className="mt-2 text-sm text-white/70">Create your free workspace in seconds. No credit card, no setup.</p>
            </div>
            <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "h-11 shrink-0 px-5 text-sm")}>
              Get started free
              <ArrowRightIcon />
            </Link>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function SectionHeading({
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
      <p className="text-sm font-semibold text-primary">
        <TypeOnce text={eyebrow} speed={45} />
      </p>
      <h2 className="text-3xl font-bold tracking-tight text-balance text-foreground">{title}</h2>
      <p className="text-base text-pretty text-muted-foreground">{description}</p>
    </Reveal>
  );
}
