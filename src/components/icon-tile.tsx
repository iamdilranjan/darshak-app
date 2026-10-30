import { cn } from "@/lib/utils";

// Icons sit on a quiet slate tile; only the page's main icon uses the brand accent.
// Green, amber and red are kept for status (good, needs a look, bad) and nothing else.
const neutral = "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] dark:border-border dark:bg-muted dark:text-foreground";
const accent = "border-[#3538CD]/20 bg-[#EAEDF7] text-[#3538CD] dark:border-[#9496F5]/25 dark:bg-[#17183D] dark:text-[#9496F5]";

const tones = {
  neutral,
  primary: accent,
  indigo: accent,
  secondary: neutral,
  info: neutral,
  teal: neutral,
  success: "border-[#179F14]/20 bg-[#EEF9EE] text-[#157F12] dark:border-[#6FD96C]/25 dark:bg-[#0F2A0F] dark:text-[#6FD96C]",
  warning: "border-[#C77D00]/20 bg-[#FFF7E8] text-[#A86A00] dark:border-[#FFC14D]/25 dark:bg-[#332701] dark:text-[#FFC14D]",
  danger: "border-[#E41F07]/20 bg-[#FDEEEC] text-[#C41A06] dark:border-[#FF8A7A]/25 dark:bg-[#3A1410] dark:text-[#FF8A7A]",
} as const;

export type IconTone = keyof typeof tones;

export function IconTile({
  icon: Icon,
  tone = "neutral",
  size = "md",
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone?: IconTone;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md border",
        size === "md" ? "size-10" : "size-8",
        tones[tone],
        className,
      )}
    >
      <Icon className={size === "md" ? "size-5" : "size-4"} />
    </span>
  );
}
