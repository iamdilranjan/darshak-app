import { cn } from "@/lib/utils";

const tones = {
  primary: "bg-[#FCE9E6] text-[#E41F07] dark:bg-[#3A140F] dark:text-[#FF8A7A]",
  secondary: "bg-[#FFF6E6] text-[#D98900] dark:bg-[#332701] dark:text-[#FFC14D]",
  info: "bg-[#EAF2FD] text-[#2F80ED] dark:bg-[#0F2440] dark:text-[#7DB0F5]",
  success: "bg-[#E8F9E8] text-[#179F14] dark:bg-[#0F2A0F] dark:text-[#6FD96C]",
  teal: "bg-[#EBF2F1] text-[#0E9384] dark:bg-[#0C2522] dark:text-[#4CC9BA]",
  indigo: "bg-[#EAEDF7] text-[#3538CD] dark:bg-[#17183D] dark:text-[#9496F5]",
} as const;

export type IconTone = keyof typeof tones;

export function IconTile({
  icon: Icon,
  tone = "primary",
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
        "flex shrink-0 items-center justify-center rounded-md",
        size === "md" ? "size-10" : "size-8",
        tones[tone],
        className,
      )}
    >
      <Icon className={size === "md" ? "size-5" : "size-4"} />
    </span>
  );
}
