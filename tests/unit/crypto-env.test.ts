import { afterEach, describe, expect, it, vi } from "vitest";
import { keyedHash, readUnsubscribeToken, unsubscribeToken } from "@/lib/waitlist/crypto";
import { readEnv } from "@/lib/waitlist/env";

const secret = "s".repeat(32);
const id = "0b9f2f5e-6a53-4d0e-9d0b-3a1f8f9a7c11";

describe("tokens", () => {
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
    DATABASE_URL: "postgresql://hidden-value", RESEND_API_KEY: "a",
    TURNSTILE_SECRET_KEY: "a", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "a", WAITLIST_SECRET: secret,
  };
  it("accepts a full set", () => expect(readEnv(full)?.TURNSTILE_SECRET_KEY).toBe("a"));
  it("works without Turnstile, and ignores half of it", () => {
    expect(readEnv({ ...full, TURNSTILE_SECRET_KEY: "", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "" })?.TURNSTILE_SECRET_KEY).toBeNull();
    expect(readEnv({ ...full, TURNSTILE_SECRET_KEY: "" })?.TURNSTILE_SECRET_KEY).toBeNull();
    expect(readEnv({ ...full, NEXT_PUBLIC_TURNSTILE_SITE_KEY: "" })?.TURNSTILE_SECRET_KEY).toBeNull();
  });
  it("names what is missing, without values", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(readEnv({ ...full, RESEND_API_KEY: "", WAITLIST_SECRET: "short" })).toBeNull();
    expect(log.mock.calls[0]?.[0]).toMatch(/RESEND_API_KEY, WAITLIST_SECRET \(needs/);
    expect(log.mock.calls[0]?.[0]).not.toMatch(/hidden-value|short/);
  });
});
