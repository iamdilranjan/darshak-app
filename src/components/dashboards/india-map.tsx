"use client";

import { useState } from "react";

import { COLS, ROWS, stateCode, TILES } from "@/lib/geo/india";
import { cn } from "@/lib/utils";

export function IndiaMap({ data, color, fmt, measure }: { data: { name: string; value: number }[]; color: string; fmt: (v: number) => string; measure: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const values = new Map<string, number>();
  const missing: string[] = [];
  for (const d of data) {
    const code = stateCode(d.name);
    if (code) values.set(code, (values.get(code) ?? 0) + d.value);
    else missing.push(d.name);
  }
  const nums = [...values.values()];
  const max = nums.length ? Math.max(...nums) : 0;
  const min = nums.length ? Math.min(...nums, 0) : 0;
  // One hue, light → dark, for magnitude.
  const shade = (v: number) => 0.18 + 0.82 * (max === min ? 1 : (v - min) / (max - min));
  const hovered = hover ? TILES.find((t) => t.code === hover) : null;

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <p className="min-h-4 truncate text-muted-foreground">
          {hovered ? (
            <>
              <span className="font-medium text-foreground">{hovered.name}</span>
              {" · "}
              {values.has(hovered.code) ? `${measure}: ${fmt(values.get(hovered.code)!)}` : "No data"}
            </>
          ) : (
            `${values.size} states / UTs with data`
          )}
        </p>
        {nums.length > 0 && (
          <div className="flex shrink-0 items-center gap-1.5 text-muted-foreground" aria-hidden="true">
            <span>{fmt(min)}</span>
            <span className="h-2 w-16 rounded-sm" style={{ background: `linear-gradient(to right, color-mix(in oklab, ${color} 18%, transparent), ${color})` }} />
            <span>{fmt(max)}</span>
          </div>
        )}
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div
          role="img"
          aria-label={`Map of India: ${measure} by state`}
          className="grid aspect-[8/7] max-h-full w-full max-w-md gap-[3px]"
          style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}
        >
          {TILES.map((t) => {
            const v = values.get(t.code);
            return (
              <button
                key={t.code}
                type="button"
                title={`${t.name}: ${v === undefined ? "no data" : fmt(v)}`}
                onMouseEnter={() => setHover(t.code)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(t.code)}
                onBlur={() => setHover(null)}
                className={cn(
                  "flex items-center justify-center rounded-[4px] text-[10px] font-semibold transition-[outline] outline-offset-1",
                  hover === t.code && "outline-2 outline-foreground",
                  v === undefined && "bg-muted text-muted-foreground",
                )}
                style={{
                  gridColumn: t.col + 1,
                  gridRow: t.row + 1,
                  ...(v !== undefined
                    ? {
                        background: `color-mix(in oklab, ${color} ${Math.round(shade(v) * 100)}%, var(--card))`,
                        color: shade(v) > 0.55 ? "#fff" : "var(--foreground)",
                      }
                    : {}),
                }}
              >
                {t.code}
              </button>
            );
          })}
        </div>
      </div>
      {missing.length > 0 && (
        <p className="truncate text-[11px] text-muted-foreground" title={missing.join(", ")}>
          Not on the map: {missing.slice(0, 4).join(", ")}
          {missing.length > 4 ? ` +${missing.length - 4} more` : ""}
        </p>
      )}
    </div>
  );
}
