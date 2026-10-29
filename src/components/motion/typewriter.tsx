"use client";

import { useEffect, useState } from "react";

import { usePrefersReducedMotion } from "@/components/motion/use-in-view";
import { cn } from "@/lib/utils";

// Shows the first phrase, then deletes it, types the next one, and so on — forever.
export function Typewriter({
  phrases,
  className,
  typeSpeed = 70,
  deleteSpeed = 35,
  pause = 1800,
}: {
  phrases: string[];
  className?: string;
  typeSpeed?: number;
  deleteSpeed?: number;
  pause?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(phrases[0]);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const phrase = phrases[index];

    // Every state change happens inside a timer, never synchronously in the effect.
    let next: () => void;
    let wait: number;
    if (!deleting && text === phrase) {
      next = () => setDeleting(true);
      wait = pause;
    } else if (deleting && text === "") {
      next = () => {
        setDeleting(false);
        setIndex((i) => (i + 1) % phrases.length);
      };
      wait = typeSpeed * 3;
    } else if (deleting) {
      next = () => setText(text.slice(0, -1));
      wait = deleteSpeed;
    } else {
      next = () => setText(phrase.slice(0, text.length + 1));
      wait = typeSpeed;
    }

    const id = setTimeout(next, wait);
    return () => clearTimeout(id);
  }, [reducedMotion, text, deleting, index, phrases, typeSpeed, deleteSpeed, pause]);

  return (
    <span className={className}>
      <span className="sr-only">{phrases[0]}</span>
      <span aria-hidden="true">
        {reducedMotion ? phrases[0] : text}
        {!reducedMotion && <Caret />}
      </span>
    </span>
  );
}

export function Caret({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "ml-0.5 inline-block h-[0.9em] w-[3px] translate-y-[0.1em] animate-caret rounded-full bg-current align-baseline",
        className,
      )}
    />
  );
}
