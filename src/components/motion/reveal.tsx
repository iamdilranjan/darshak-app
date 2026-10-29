"use client";

import { useInView } from "@/components/motion/use-in-view";
import { cn } from "@/lib/utils";

// Fades and lifts its children in when they scroll into view. CSS animations
// inside stay paused until then, so they play when the user actually sees them.
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.15 });

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none",
        inView
          ? "translate-y-0 opacity-100"
          : "translate-y-6 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 [&_*]:[animation-play-state:paused]",
        className,
      )}
    >
      {children}
    </div>
  );
}
