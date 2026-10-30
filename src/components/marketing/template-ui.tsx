import { cn } from "@/lib/utils";

// Small building blocks that follow the CRMS template (style.css): soft badges with a
// bottom rule, insight cards with a coloured left bar, white 5px cards with a light shadow.

export type Tone = "primary" | "secondary" | "success" | "info" | "indigo" | "teal" | "warning";

const SOFT: Record<Tone, string> = {
  primary: "bg-[#fce9e6] text-[#E41F07] border-[#E41F07]",
  secondary: "bg-[#fff6e6] text-[#C77D00] border-[#FFA201]",
  success: "bg-[#e8f9e8] text-[#139411] border-[#1ABE17]",
  info: "bg-[#eaf2fd] text-[#2F80ED] border-[#2F80ED]",
  indigo: "bg-[#EAEDF7] text-[#3538CD] border-[#3538CD]",
  teal: "bg-[#EBF2F1] text-[#0E9384] border-[#0E9384]",
  warning: "bg-[#fef8e6] text-[#B98500] border-[#f9b801]",
};

const BAR: Record<Tone, string> = {
  primary: "before:bg-[#E41F07]",
  secondary: "before:bg-[#FFA201]",
  success: "before:bg-[#1ABE17]",
  info: "before:bg-[#2F80ED]",
  indigo: "before:bg-[#3538CD]",
  teal: "before:bg-[#0E9384]",
  warning: "before:bg-[#f9b801]",
};

export const iconTone = (tone: Tone) => SOFT[tone].replace(/border-\[[^\]]+\]/, "");

export function SoftBadge({ tone = "primary", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border-b px-1.5 py-[3px] text-xs font-medium", SOFT[tone], className)}>{children}</span>
  );
}

export function TCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-[5px] border border-[#E2E8F0] bg-white shadow-[0px_4px_4px_0px_rgba(219,219,219,0.25)]", className)}>{children}</div>;
}

export function TCardHeader({ title, action, className }: { title: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-3.5", className)}>
      <h3 className="text-base font-semibold text-[#1F2020]">{title}</h3>
      {action}
    </div>
  );
}

// "ai-insight": white card with a 3px coloured bar on the left.
export function InsightCard({ tone, className, children }: { tone: Tone; className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "relative h-full rounded-lg border border-[#E2E8F0] bg-white py-4 pr-4 pl-5 transition-shadow before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:rounded-l-lg hover:shadow-[0px_4px_4px_0px_rgba(219,219,219,0.25)]",
        BAR[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}

export function IconBox({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-[18px]", iconTone(tone), className)}>{children}</span>;
}
