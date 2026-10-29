import { randomBytes } from "node:crypto";

import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("encryptSecret / decryptSecret", () => {
  beforeAll(() => {
    process.env.DATA_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  });

  it("round-trips and never stores the plain text", async () => {
    const { decryptSecret, encryptSecret } = await import("@/lib/connectors/crypto");
    const stored = encryptSecret("s3cret-p@ss");
    expect(stored).not.toContain("s3cret");
    expect(stored.startsWith("v1:")).toBe(true);
    expect(decryptSecret(stored)).toBe("s3cret-p@ss");
    // A fresh IV each time, so equal passwords don't look equal.
    expect(encryptSecret("s3cret-p@ss")).not.toBe(stored);
  });

  it("rejects tampered ciphertext", async () => {
    const { decryptSecret, encryptSecret } = await import("@/lib/connectors/crypto");
    const [v, iv, tag, data] = encryptSecret("abc").split(":");
    const flipped = Buffer.from(data, "base64");
    flipped[0] ^= 1;
    expect(() => decryptSecret([v, iv, tag, flipped.toString("base64")].join(":"))).toThrow();
  });
});
