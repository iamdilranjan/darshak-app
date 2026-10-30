"use client";

import { BellRingIcon, CalendarClockIcon, CheckIcon, CopyIcon, FileDownIcon, Link2Icon, MicIcon, SparklesIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BrandLogo } from "@/components/connectors/brand-logo";
import { SoftBadge, TCard, TCardHeader } from "@/components/marketing/template-ui";
import { cn } from "@/lib/utils";

// Sample numbers for the illustrations — not customer data.
const TABS = [
  { id: "why", title: "Explains why numbers changed", text: "Ask in Hindi, English or Hinglish. Darshak finds which region, product or channel moved the total." },
  { id: "report", title: "Builds the report for you", text: "Summary, KPIs with change vs last month, charts and a 3-month forecast — the moment data arrives." },
  { id: "automate", title: "Sends it every morning", text: "Scheduled summaries and alerts by email, so your team sees changes without opening anything." },
  { id: "connect", title: "Stays connected and live", text: "Sheets, Tally, Shopify, Razorpay, Zoho and databases refresh on their own." },
  { id: "share", title: "Shares safely", text: "PDF, Excel and read-only links that never expose your raw file." },
] as const;

type TabId = (typeof TABS)[number]["id"];

// Scroll-driven on large screens: the product panel stays pinned while the list scrolls
// past, and the feature nearest the middle of the screen is the one shown. Phones get each
// feature followed by its panel.
export function FeatureTabs() {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      // A thin band across the middle of the viewport.
      { rootMargin: "-45% 0px -50% 0px" },
    );
    items.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const Active = PANELS[TABS[active].id];

  return (
    <>
      <div className="hidden lg:grid lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-14">
        <ol className="relative">
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 rounded-full bg-[#E2E8F0]" />
          <span
            aria-hidden="true"
            className="absolute top-0 left-0 w-0.5 rounded-full bg-[#3538CD] transition-[height] duration-500 ease-out"
            style={{ height: `${((active + 1) / TABS.length) * 100}%` }}
          />
          {TABS.map((t, i) => {
            const on = i === active;
            return (
              <li
                key={t.id}
                data-index={i}
                ref={(el) => {
                  items.current[i] = el;
                }}
                className="flex min-h-[42vh] items-center"
              >
                <button
                  type="button"
                  aria-current={on ? "step" : undefined}
                  onClick={() => items.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" })}
                  className={cn("pl-7 text-left transition-opacity duration-300", on ? "opacity-100" : "opacity-40 hover:opacity-70")}
                >
                  <span className="text-xs font-semibold text-[#3538CD] tabular-nums">0{i + 1}</span>
                  <p className="mt-1.5 text-xl font-semibold text-[#1F2020]">{t.title}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#707070]">{t.text}</p>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="relative">
          <div className="sticky top-28">
            <div key={TABS[active].id} className="animate-fade-up">
              <Active />
            </div>
            <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
              {TABS.map((t, i) => (
                <span key={t.id} className={cn("h-1.5 rounded-full transition-all duration-300", i === active ? "w-6 bg-[#3538CD]" : "w-1.5 bg-[#C9CBF2]")} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-12 lg:hidden">
        {TABS.map((t, i) => {
          const P = PANELS[t.id];
          return (
            <div key={t.id}>
              <span className="text-xs font-semibold text-[#3538CD]">0{i + 1}</span>
              <p className="mt-1 text-lg font-semibold text-[#1F2020]">{t.title}</p>
              <p className="mt-1.5 mb-4 text-sm leading-relaxed text-[#707070]">{t.text}</p>
              <P />
            </div>
          );
        })}
      </div>
    </>
  );
}

function Panel({ title, action, children }: { title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <TCard>
      <TCardHeader title={title} action={action} />
      <div className="p-5">{children}</div>
    </TCard>
  );
}

function WhyPanel() {
  const rows = [
    { g: "South", a: "₹6.2L", b: "₹4.6L", c: -1.6 },
    { g: "Bags", a: "₹3.1L", b: "₹2.2L", c: -0.9 },
    { g: "North", a: "₹4.0L", b: "₹3.7L", c: -0.3 },
    { g: "West", a: "₹5.5L", b: "₹5.9L", c: 0.4 },
  ];
  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <SparklesIcon className="size-4 text-[#3538CD]" />
          Ask Darshak
        </span>
      }
    >
      <div className="ml-auto flex w-fit items-center gap-2 rounded-[5px] bg-[#1F2020] px-3.5 py-2 text-sm text-white">
        <MicIcon className="size-3.5" />
        March mein sales kyun giri?
      </div>
      <p className="mt-4 text-sm leading-relaxed text-[#1F2020]">
        Sales fell <b className="text-[#EF1E1E]">₹2.4L (−9%)</b> from February. <b>South</b> and the <b>Bags</b> category explain most of the drop; West
        grew.
      </p>
      <div className="mt-4 overflow-hidden rounded-[5px] border border-[#E2E8F0]">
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
            {rows.map((r) => (
              <tr key={r.g} className="border-t border-[#E2E8F0]">
                <td className="px-3 py-2 font-medium text-[#1F2020]">{r.g}</td>
                <td className="px-3 py-2 tabular-nums">{r.a}</td>
                <td className="px-3 py-2 tabular-nums">{r.b}</td>
                <td className={cn("px-3 py-2 text-right font-medium tabular-nums", r.c < 0 ? "text-[#EF1E1E]" : "text-[#139411]")}>
                  {r.c > 0 ? "+" : "−"}₹{Math.abs(r.c)}L
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ReportPanel() {
  const months = [42, 48, 45, 58, 62, 71, 68, 82];
  const max = 90;
  return (
    <Panel title="Sales 2026" action={<span className="text-xs text-[#9D9D9D]">12,480 rows</span>}>
      <p className="rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9] px-3.5 py-2.5 text-sm text-[#1F2020]">
        Revenue totals <b>₹48.2L</b>, up <b>12.4%</b> on last month. <b>West</b> leads with 38%. Next month: about <b>₹52L</b> (likely ₹47–57L).
      </p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {[
          { k: "Revenue", v: "₹48.2L", c: "+12.4%" },
          { k: "Orders", v: "3,912", c: "+8.1%" },
          { k: "Avg. order", v: "₹1,232", c: "+3.9%" },
        ].map((m) => (
          <div key={m.k} className="rounded-[5px] border border-[#E2E8F0] p-3">
            <p className="text-xs text-[#707070]">{m.k}</p>
            <p className="mt-0.5 text-lg font-bold text-[#1F2020]">{m.v}</p>
            <p className="text-xs font-medium text-[#139411]">{m.c} vs last month</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex h-28 items-end gap-2 rounded-[5px] border border-[#E2E8F0] p-3">
        {months.map((v, i) => (
          <div key={i} className={cn("flex-1 rounded-t-[3px]", i === months.length - 1 ? "bg-[#3538CD]" : "bg-[#C9CBF2]")} style={{ height: `${(v / max) * 100}%` }} />
        ))}
        {[86, 91].map((v) => (
          <div key={v} className="flex-1 rounded-t-[3px] border border-b-0 border-dashed border-[#3538CD]/60 bg-[#F3F4FC]" style={{ height: `${(v / max) * 100}%` }} />
        ))}
      </div>
    </Panel>
  );
}

function AutomatePanel() {
  const rows = [
    { icon: CalendarClockIcon, name: "Sales — daily summary", when: "Every day, 9:00 AM", status: "Active" },
    { icon: BellRingIcon, name: "Revenue drops 20%", when: "Checked daily, 8:00 PM", status: "Active" },
    { icon: CalendarClockIcon, name: "Weekly review", when: "Mondays, 9:00 AM", status: "Active" },
    { icon: BellRingIcon, name: "Stock below 50", when: "Checked daily", status: "Paused" },
  ];
  return (
    <Panel title="Automations" action={<span className="text-xs text-[#9D9D9D]">Times in IST</span>}>
      <ul className="divide-y divide-[#E2E8F0] rounded-[5px] border border-[#E2E8F0]">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-3 px-3.5 py-3">
            <span className="flex size-8 items-center justify-center rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9] text-[#1F2020]">
              <r.icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#1F2020]">{r.name}</p>
              <p className="text-xs text-[#707070]">{r.when}</p>
            </div>
            <SoftBadge tone={r.status === "Active" ? "success" : "warning"}>{r.status}</SoftBadge>
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-[5px] border border-[#E2E8F0] p-3.5">
        <p className="text-xs text-[#9D9D9D]">Email · today 9:00 AM</p>
        <p className="mt-1 text-sm font-semibold text-[#1F2020]">Sales 2026: Revenue ₹4.8L yesterday</p>
        <p className="mt-0.5 text-sm text-[#707070]">Up 6% on the day, led by West. Bags still below last week.</p>
      </div>
    </Panel>
  );
}

function ConnectPanel() {
  const items = [
    { brand: "gsheet", name: "Report_Requests", src: "Google Sheets · 2 tabs", t: "4 min ago" },
    { brand: "tally", name: "Sales vouchers FY26", src: "Tally", t: "1 h ago" },
    { brand: "shopify", name: "Shopify orders", src: "Shopify", t: "12 min ago" },
    { brand: "razorpay", name: "Payments", src: "Razorpay", t: "30 min ago" },
    { brand: "postgres", name: "Sales DB", src: "PostgreSQL", t: "15 min ago" },
  ];
  return (
    <Panel title="Live reports" action={<span className="text-xs text-[#9D9D9D]">Refresh on their own</span>}>
      <ul className="divide-y divide-[#E2E8F0] rounded-[5px] border border-[#E2E8F0]">
        {items.map((i) => (
          <li key={i.name} className="flex items-center gap-3 px-3.5 py-2.5">
            <BrandLogo brand={i.brand} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#1F2020]">{i.name}</p>
              <p className="text-xs text-[#707070]">{i.src}</p>
            </div>
            <span className="flex items-center gap-1.5 text-xs text-[#707070]">
              <span className="size-1.5 rounded-full bg-[#1ABE17]" />
              Synced {i.t}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function SharePanel() {
  return (
    <Panel title="Share “Sales 2026”">
      <p className="text-sm text-[#707070]">Anyone with the link sees the KPIs and charts — never the raw data file.</p>
      <div className="mt-3 flex items-center gap-2">
        <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9] px-3 font-mono text-xs text-[#5A5B5B]">
          <Link2Icon className="size-3.5 shrink-0" />
          <span className="truncate">darshak.app/share/9f3c…a71b</span>
        </div>
        <span className="inline-flex h-9 items-center gap-1.5 rounded-[5px] border border-[#E8E8E8] bg-white px-3 text-sm font-medium text-[#1F2020]">
          <CopyIcon className="size-3.5" />
          Copy
        </span>
      </div>
      <ul className="mt-4 flex flex-col gap-2 text-sm text-[#1F2020]">
        {["Expires in 30 days", "Shows current filters: South · Q2", "Turn off anytime"].map((t) => (
          <li key={t} className="flex items-center gap-2">
            <CheckIcon className="size-4 text-[#1F2020]" />
            {t}
          </li>
        ))}
      </ul>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {["Report as PDF", "Data as Excel", "Data as CSV"].map((t) => (
          <span key={t} className="inline-flex items-center justify-center gap-1.5 rounded-[5px] border border-[#E2E8F0] px-2 py-2 text-xs font-medium text-[#1F2020]">
            <FileDownIcon className="size-3.5" />
            {t}
          </span>
        ))}
      </div>
    </Panel>
  );
}

const PANELS: Record<TabId, () => React.ReactElement> = {
  why: WhyPanel,
  report: ReportPanel,
  automate: AutomatePanel,
  connect: ConnectPanel,
  share: SharePanel,
};
