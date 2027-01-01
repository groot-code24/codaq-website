import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashToken, unsubscribeToken } from "@/lib/waitlist/crypto";
import type { Email } from "@/lib/waitlist/email";
import { confirmPlace, finishLeftovers, leaveList, signUp, type WaitlistServices } from "@/lib/waitlist/service";

const id = "0b9f2f5e-6a53-4d0e-9d0b-3a1f8f9a7c11";
const secret = "s".repeat(32);
const input = { email: "Ana@Example.com", role: "owner", spamToken: "ok", ip: "203.0.113.7" };

function services<T extends Partial<WaitlistServices>>(overrides: T = {} as T) {
  return {
    secret,
    passesSpamCheck: vi.fn(async () => true),
    begin: vi.fn<WaitlistServices["begin"]>(async () => ({ outcome: "pending", id })),
    confirm: vi.fn<WaitlistServices["confirm"]>(async () => ({ id, email: "ana@example.com" })),
    find: vi.fn<WaitlistServices["find"]>(async () => ({ email: "ana@example.com", onNewsletter: true })),
    unfinished: vi.fn<WaitlistServices["unfinished"]>(async () => []),
    mark: vi.fn<WaitlistServices["mark"]>(async () => undefined),
    remove: vi.fn(async () => undefined),
    cleanUp: vi.fn(async () => undefined),
    subscribe: vi.fn<WaitlistServices["subscribe"]>(async () => undefined),
    unsubscribe: vi.fn<WaitlistServices["unsubscribe"]>(async () => undefined),
    send: vi.fn<WaitlistServices["send"]>(async () => undefined),
    ...overrides,
  };
}

let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => void (log = vi.spyOn(console, "error").mockImplementation(() => undefined)));
afterEach(() => {
  // Whatever happened, no address and no IP may reach the log.
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/ana@example|203\.0\.113/i);
  vi.restoreAllMocks();
});

const fails = async () => {
  throw new Error("could not write ana@example.com");
};

describe("signing up", () => {
  it("saves the lower-cased address, hashes everything else, and emails the raw token", async () => {
    const s = services();
    expect(await signUp(input, s)).toEqual({ status: "success" });
    const saved = s.begin.mock.calls[0]![0];
    expect(saved).toMatchObject({ email: "ana@example.com", role: "owner" });
    expect(saved.ipKey).not.toContain("203");
    const [to, email] = s.send.mock.calls[0]! as [string, Email];
    expect(to).toBe("ana@example.com");
    const token = /confirm\?token=([\w-]+)/.exec(email.text)![1]!;
    expect(saved.tokenHash).toBe(hashToken(token));
    expect(email.html).toContain(`token=${token}`);
    expect(email.html).toContain(`/unsubscribe?token=${unsubscribeToken(secret, id)}`);
  });

  it("answers the same for a confirmed address, but sends no confirmation link", async () => {
    const s = services({ begin: async () => ({ outcome: "already_confirmed", id }) });
    expect(await signUp(input, s)).toEqual({ status: "success" });
    const [, email] = s.send.mock.calls[0]! as [string, Email];
    expect(email.text).not.toContain("/confirm");
    expect(email.text).toContain("/unsubscribe?token=");
  });

  it("stops before anything is saved when the address or spam check is bad", async () => {
    const s = services({ passesSpamCheck: vi.fn(async () => false) });
    expect((await signUp({ ...input, email: "no" }, s)).status).toBe("invalid");
    expect(await signUp({ ...input, spamToken: null }, s)).toEqual({ status: "error", reason: "spam_check" });
    expect(await signUp(input, s)).toEqual({ status: "error", reason: "spam_check" });
    expect(s.begin).not.toHaveBeenCalled();
  });

  it("sends nothing when limited", async () => {
    const s = services({ begin: async () => ({ outcome: "limited" }) });
    expect(await signUp(input, s)).toEqual({ status: "limited" });
    expect(s.send).not.toHaveBeenCalled();
  });

  it.each(["passesSpamCheck", "begin", "send"] as const)("never reports success when %s fails", async (step) => {
    expect(await signUp(input, services({ [step]: fails }))).toEqual({ status: "error", reason: "server" });
    expect(log).toHaveBeenCalledOnce();
  });
});

describe("links", () => {
  const token = "a".repeat(43);
  let work: Promise<unknown> | undefined;
  const later = (run: () => Promise<unknown>) => void (work = run());

  it("confirm reports done, a dead link, and a failure", async () => {
    expect(await confirmPlace(token, services(), later)).toBe("done");
    expect(await confirmPlace(token, services({ confirm: async () => null }), later)).toBe("bad_link");
    expect(await confirmPlace("nonsense", services({ confirm: fails }), later)).toBe("bad_link");
    expect(await confirmPlace(token, services({ confirm: fails }), later)).toBe("error");
  });
  it("confirming sends the booking email and joins the newsletter list, once each", async () => {
    const s = services();
    await confirmPlace(token, s, later);
    await work;
    const [to, email, onceKey] = s.send.mock.calls[0]!;
    expect([to, onceKey]).toEqual(["ana@example.com", `welcome/${id}`]);
    expect(email.subject).toBe("Your place in the CODAQ presale is booked");
    expect(email.html).toContain(`/unsubscribe?token=${unsubscribeToken(secret, id)}`);
    expect(s.subscribe).toHaveBeenCalledWith("ana@example.com");
    expect(s.mark.mock.calls).toEqual([[id, "welcome"], [id, "newsletter"]]);
  });
  it("still confirms when those fail, and leaves them open for the daily job", async () => {
    const s = services({ send: vi.fn(fails) });
    expect(await confirmPlace(token, s, later)).toBe("done");
    await work;
    expect(s.mark.mock.calls).toEqual([[id, "newsletter"]]);
  });
  it("the daily job cleans up and repeats only what is open", async () => {
    const left = { id, email: "ana@example.com", welcomed: true, onNewsletter: false };
    const s = services({ unfinished: async () => [left] });
    expect(await finishLeftovers(s)).toBe(true);
    expect(s.cleanUp).toHaveBeenCalledOnce();
    expect(s.send).not.toHaveBeenCalled();
    expect(s.mark.mock.calls).toEqual([[id, "newsletter"]]);
    expect(await finishLeftovers(services({ unfinished: async () => [left], subscribe: fails }))).toBe(false);
    expect(await finishLeftovers(services({ cleanUp: fails }))).toBe(false);
  });
  it("leaving takes the address off the newsletter first, and keeps the record if that fails", async () => {
    const s = services({ unsubscribe: vi.fn(fails) });
    expect(await leaveList(unsubscribeToken(secret, id), s)).toBe("error");
    expect(s.remove).not.toHaveBeenCalled();
    // Never on the newsletter: nothing to take off, so a failure there does not stop it.
    const never = services({ unsubscribe: vi.fn(fails), find: async () => ({ email: "ana@example.com", onNewsletter: false }) });
    expect(await leaveList(unsubscribeToken(secret, id), never)).toBe("done");
    expect(never.remove).toHaveBeenCalledWith(id);
    // Already gone counts as done.
    expect(await leaveList(unsubscribeToken(secret, id), services({ find: async () => null }))).toBe("done");
  });
  it("unsubscribe only deletes with a valid signature", async () => {
    const s = services();
    expect(await leaveList(`${id}.forged`, s)).toBe("bad_link");
    expect(s.remove).not.toHaveBeenCalled();
    expect(await leaveList(unsubscribeToken(secret, id), s)).toBe("done");
    expect(s.remove).toHaveBeenCalledWith(id);
  });
});
