// A deliberately simple, explainable forecast: a straight trend line fitted to
// the history (least squares), with an 80% prediction range that widens the
// further ahead it looks. No seasonality — the UI says so.

import type { DateGrain } from "@/lib/query/engine";

export type ForecastPoint = { label: string; value: number; low: number; high: number };

export const MIN_HISTORY = 4;
const Z80 = 1.2816;

export function forecastSeries(
  points: { label: string; value: number }[],
  periods: number,
  grain: DateGrain,
): ForecastPoint[] | null {
  const n = points.length;
  if (n < MIN_HISTORY || periods < 1) return null;

  const ys = points.map((p) => p.value);
  const xMean = (n - 1) / 2;
  const yMean = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let sxy = 0;
  ys.forEach((y, x) => {
    sxx += (x - xMean) ** 2;
    sxy += (x - xMean) * (y - yMean);
  });
  const slope = sxy / sxx;
  const intercept = yMean - slope * xMean;
  const residuals = ys.map((y, x) => y - (intercept + slope * x));
  const se = Math.sqrt(residuals.reduce((s, r) => s + r * r, 0) / Math.max(1, n - 2));
  // Money, counts and quantities can't go negative; don't forecast below zero for them.
  const floor = ys.every((y) => y >= 0) ? 0 : -Infinity;

  const last = points[n - 1].label;
  return Array.from({ length: Math.min(periods, 24) }, (_, i) => {
    const x = n + i;
    const value = intercept + slope * x;
    const spread = Z80 * se * Math.sqrt(1 + 1 / n + (x - xMean) ** 2 / sxx);
    return {
      label: nextBucket(last, grain, i + 1),
      value: Math.max(floor, value),
      low: Math.max(floor, value - spread),
      high: Math.max(floor, value + spread),
    };
  });
}

// Moves a bucket key (2026-03-24, 2026-W12, 2026-03, 2026-Q1, 2026) forward by k periods.
export function nextBucket(key: string, grain: DateGrain, k: number): string {
  const pad = (v: number) => String(v).padStart(2, "0");
  switch (grain) {
    case "day": {
      const d = new Date(`${key}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + k);
      return d.toISOString().slice(0, 10);
    }
    case "week": {
      const [y, w] = key.split("-W").map(Number);
      const total = w - 1 + k;
      // ISO years have 52 or 53 weeks; 52 is close enough for labels this far out.
      return `${y + Math.floor(total / 52)}-W${pad((total % 52) + 1)}`;
    }
    case "month": {
      const [y, m] = key.split("-").map(Number);
      const total = y * 12 + (m - 1) + k;
      return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
    }
    case "quarter": {
      const [y, q] = key.split("-Q").map(Number);
      const total = y * 4 + (q - 1) + k;
      return `${Math.floor(total / 4)}-Q${(total % 4) + 1}`;
    }
    case "year":
      return String(Number(key) + k);
  }
}
