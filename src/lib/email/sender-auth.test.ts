import { describe, expect, it } from "vitest";

import { senderVerified } from "./sender-auth";

describe("senderVerified", () => {
  it("accepts an SPF pass from the sender's own domain", () => {
    const headers = [{ Name: "Received-SPF", Value: "Pass (sender SPF authorized) identity=mailfrom; client-ip=1.2.3.4; envelope-from=asha@shop.in" }];
    expect(senderVerified("asha@shop.in", headers)).toBe(true);
  });

  it("accepts aligned DKIM or DMARC passes", () => {
    expect(senderVerified("a@mail.acme.com", [{ Name: "Authentication-Results", Value: "mx; dkim=pass header.d=acme.com; spf=none" }])).toBe(true);
    expect(senderVerified("a@acme.com", [{ Name: "Authentication-Results", Value: "mx; dmarc=pass (p=none) header.from=acme.com" }])).toBe(true);
  });

  it("rejects spoofed or unchecked mail", () => {
    expect(senderVerified("ceo@acme.com", [])).toBe(false);
    expect(senderVerified("ceo@acme.com", [{ Name: "Received-SPF", Value: "Fail envelope-from=ceo@acme.com" }])).toBe(false);
    expect(senderVerified("ceo@acme.com", [{ Name: "Received-SPF", Value: "Pass envelope-from=x@evil.com" }])).toBe(false);
    expect(senderVerified("ceo@acme.com", [{ Name: "Authentication-Results", Value: "dkim=pass header.d=notacme.com" }])).toBe(false);
  });
});
