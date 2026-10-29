import { describe, expect, it } from "vitest";

import { looksLikeStates, stateCode } from "@/lib/geo/india";

describe("Indian state names", () => {
  it("matches common spellings and codes", () => {
    expect(stateCode("Maharashtra")).toBe("MH");
    expect(stateCode("NCT of Delhi")).toBe("DL");
    expect(stateCode("Orissa")).toBe("OR");
    expect(stateCode("Jammu & Kashmir")).toBe("JK");
    expect(stateCode("tn")).toBe("TN");
    expect(stateCode("Pondicherry")).toBe("PY");
    expect(stateCode("North")).toBeNull();
  });

  it("recognises a column of states but not regions", () => {
    expect(looksLikeStates(["Karnataka", "Kerala", "Goa", "Gujarat"])).toBe(true);
    expect(looksLikeStates(["North", "South", "East", "West"])).toBe(false);
  });
});
