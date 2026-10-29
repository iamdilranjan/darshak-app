// India as a tile grid: one equal square per state / UT, placed roughly where it is.
// Equal tiles keep small states (Goa, Delhi, the North-East) as visible as large ones.
export const TILES: { code: string; name: string; col: number; row: number }[] = [
  { code: "JK", name: "Jammu & Kashmir", col: 2, row: 0 },
  { code: "LA", name: "Ladakh", col: 3, row: 0 },
  { code: "CH", name: "Chandigarh", col: 0, row: 1 },
  { code: "PB", name: "Punjab", col: 1, row: 1 },
  { code: "HP", name: "Himachal Pradesh", col: 2, row: 1 },
  { code: "UK", name: "Uttarakhand", col: 3, row: 1 },
  { code: "RJ", name: "Rajasthan", col: 0, row: 2 },
  { code: "HR", name: "Haryana", col: 1, row: 2 },
  { code: "DL", name: "Delhi", col: 2, row: 2 },
  { code: "UP", name: "Uttar Pradesh", col: 3, row: 2 },
  { code: "BR", name: "Bihar", col: 4, row: 2 },
  { code: "SK", name: "Sikkim", col: 5, row: 2 },
  { code: "AR", name: "Arunachal Pradesh", col: 7, row: 2 },
  { code: "GJ", name: "Gujarat", col: 0, row: 3 },
  { code: "MP", name: "Madhya Pradesh", col: 1, row: 3 },
  { code: "CT", name: "Chhattisgarh", col: 2, row: 3 },
  { code: "JH", name: "Jharkhand", col: 3, row: 3 },
  { code: "WB", name: "West Bengal", col: 4, row: 3 },
  { code: "ML", name: "Meghalaya", col: 5, row: 3 },
  { code: "AS", name: "Assam", col: 6, row: 3 },
  { code: "NL", name: "Nagaland", col: 7, row: 3 },
  { code: "DN", name: "Dadra & Nagar Haveli and Daman & Diu", col: 0, row: 4 },
  { code: "MH", name: "Maharashtra", col: 1, row: 4 },
  { code: "TG", name: "Telangana", col: 2, row: 4 },
  { code: "OR", name: "Odisha", col: 3, row: 4 },
  { code: "TR", name: "Tripura", col: 5, row: 4 },
  { code: "MZ", name: "Mizoram", col: 6, row: 4 },
  { code: "MN", name: "Manipur", col: 7, row: 4 },
  { code: "GA", name: "Goa", col: 0, row: 5 },
  { code: "KA", name: "Karnataka", col: 1, row: 5 },
  { code: "AP", name: "Andhra Pradesh", col: 2, row: 5 },
  { code: "LD", name: "Lakshadweep", col: 0, row: 6 },
  { code: "KL", name: "Kerala", col: 1, row: 6 },
  { code: "TN", name: "Tamil Nadu", col: 2, row: 6 },
  { code: "PY", name: "Puducherry", col: 3, row: 6 },
  { code: "AN", name: "Andaman & Nicobar", col: 5, row: 6 },
];

export const COLS = 8;
export const ROWS = 7;

const squash = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");

// Common spellings and abbreviations people use in their data.
const ALIASES: Record<string, string> = {
  jammuandkashmir: "JK", jandk: "JK", jk: "JK", kashmir: "JK",
  ladakh: "LA",
  chandigarh: "CH",
  punjab: "PB",
  himachal: "HP", himachalpradesh: "HP",
  uttarakhand: "UK", uttaranchal: "UK", ut: "UK",
  rajasthan: "RJ",
  haryana: "HR",
  delhi: "DL", newdelhi: "DL", nctofdelhi: "DL", nctdelhi: "DL",
  uttarpradesh: "UP",
  bihar: "BR",
  sikkim: "SK",
  arunachal: "AR", arunachalpradesh: "AR",
  gujarat: "GJ",
  madhyapradesh: "MP",
  chhattisgarh: "CT", chattisgarh: "CT", cg: "CT",
  jharkhand: "JH",
  westbengal: "WB", bengal: "WB",
  meghalaya: "ML",
  assam: "AS",
  nagaland: "NL",
  dadraandnagarhaveli: "DN", damananddiu: "DN", dadraandnagarhavelianddamananddiu: "DN", dnhdd: "DN",
  maharashtra: "MH",
  telangana: "TG", ts: "TG",
  odisha: "OR", orissa: "OR", od: "OR",
  tripura: "TR",
  mizoram: "MZ",
  manipur: "MN",
  goa: "GA",
  karnataka: "KA",
  andhrapradesh: "AP", andhra: "AP",
  lakshadweep: "LD",
  kerala: "KL",
  tamilnadu: "TN",
  puducherry: "PY", pondicherry: "PY",
  andamanandnicobar: "AN", andamanandnicobarislands: "AN", andaman: "AN",
};
const CODES = new Set(TILES.map((t) => t.code));

export function stateCode(label: string): string | null {
  const key = squash(label);
  if (ALIASES[key]) return ALIASES[key];
  const upper = label.trim().toUpperCase();
  return CODES.has(upper) ? upper : null;
}

// True when most labels look like Indian states (used to suggest the map).
export function looksLikeStates(labels: string[]): boolean {
  if (labels.length < 3) return false;
  return labels.filter((l) => stateCode(l)).length / labels.length >= 0.6;
}
