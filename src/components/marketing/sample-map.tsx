"use client";

import { IndiaMap } from "@/components/dashboards/india-map";

// Sample numbers for the landing page illustration — not customer data.
const stateSales = [
  ["Maharashtra", 92], ["Karnataka", 61], ["Tamil Nadu", 54], ["Delhi", 48], ["Gujarat", 39], ["Uttar Pradesh", 35],
  ["Telangana", 26], ["West Bengal", 21], ["Kerala", 18], ["Rajasthan", 12], ["Punjab", 9], ["Goa", 6], ["Assam", 4], ["Odisha", 7],
].map(([name, value]) => ({ name: name as string, value: value as number }));

export function SampleIndiaMap() {
  return <IndiaMap data={stateSales} color="#E41F07" fmt={(v) => `₹${v}L`} measure="Sales" />;
}
