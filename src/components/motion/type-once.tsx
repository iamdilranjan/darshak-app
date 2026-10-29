"use client";

import { useEffect, useState } from "react";

import { Caret } from "@/components/motion/typewriter";
import { useInView, usePrefersReducedMotion } from "@/components/motion/use-in-view";

// Types `text` once when scrolled into view. When done, swaps in `children`
// (e.g. the same sentence with bold/colored parts) if provided.
export function TypeOnce({
  text,
  children,
  delay = 0,
  speed = 28,
  className,
}: {
  text: string;
  children?: React.ReactNode;
  delay?: number;
  speed?: number;
  className?: string;
}) {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const reducedMotion = usePrefersReducedMotion();
  const [count, setCount] = useState(0);
  const done = reducedMotion || count >= text.length;

  useEffect(() => {
    if (!inView || done) return;
    const id = setTimeout(() => setCount((c) => c + 1), count === 0 ? delay : speed);
    return () => clearTimeout(id);
  }, [inView, count, done, delay, speed]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {done ? (children ?? text) : text.slice(0, count)}
        {!done && inView && count > 0 && <Caret className="w-[2px]" />}
      </span>
    </span>
  );
}
