import { afterEach, describe, expect, it, vi } from "vitest";
import { hashToken, keyedHash, looksLikeToken, newToken, readUnsubscribeToken, unsubscribeToken } from "@/lib/waitlist/crypto";
import { readEnv } from "@/lib/waitlist/env";

const secret = "s".repeat(32);
const id = "0b9f2f5e-6a53-4d0e-9d0b-3a1f8f9a7c11";

describe("tokens", () => {
  it("are random and hashed one way", () => {
    const token = newToken();
    expect(looksLikeToken(token)).toBe(true);
    expect(newToken()).not.toBe(token);
    expect(hashToken(token)).not.toContain(token);
  });
  it("keyed hashes depend on the secret and the purpose", () => {
    expect(keyedHash(secret, "ip", "1.2.3.4")).not.toBe(keyedHash("t".repeat(32), "ip", "1.2.3.4"));
    expect(keyedHash(secret, "ip", "x")).not.toBe(keyedHash(secret, "email", "x"));
  });
  it("unsubscribe links cannot be forged", () => {
    const token = unsubscribeToken(secret, id);
    expect(readUnsubscribeToken(secret, token)).toBe(id);
    expect(readUnsubscribeToken(secret, token.replace("0b9f", "0b9e"))).toBeNull();
    expect(readUnsubscribeToken("t".repeat(32), token)).toBeNull();
    for (const bad of [undefined, "", id, `${id}.`, `${token}.x`]) expect(readUnsubscribeToken(secret, bad)).toBeNull();
  });
});

describe("environment", () => {
  afterEach(() => vi.restoreAllMocks());
  const full = {
    SUPABASE_URL: "http://x", SUPABASE_SECRET_KEY: "hidden-value", RESEND_API_KEY: "a",
    TURNSTILE_SECRET_KEY: "a", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "a", WAITLIST_SECRET: secret,
  };
  it("accepts a full set", () => expect(readEnv(full)).toEqual(full));
  it("names what is missing, without values", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(readEnv({ ...full, RESEND_API_KEY: "", WAITLIST_SECRET: "short" })).toBeNull();
    expect(log.mock.calls[0]?.[0]).toMatch(/RESEND_API_KEY, WAITLIST_SECRET \(needs/);
    expect(log.mock.calls[0]?.[0]).not.toMatch(/hidden-value|short/);
  });
});
