import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { unsubscribeToken } from "@/lib/waitlist/crypto";
import type { Email } from "@/lib/waitlist/email";
import { finishLeftovers, leaveList, signUp, type WaitlistServices } from "@/lib/waitlist/service";

const id = "0b9f2f5e-6a53-4d0e-9d0b-3a1f8f9a7c11";
const secret = "s".repeat(32);
const input = { email: "Ana@Example.com", role: "owner", trap: "", spamToken: "ok", ip: "203.0.113.7" };

function services<T extends Partial<WaitlistServices>>(overrides: T = {} as T) {
  return {
    secret,
    passesSpamCheck: vi.fn(async () => true),
    join: vi.fn<WaitlistServices["join"]>(async () => ({ outcome: "joined", id })),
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

let work: Promise<unknown> | undefined;
const later = (run: () => Promise<unknown>) => void (work = run());
beforeEach(() => void (work = undefined));

describe("signing up", () => {
  it("saves the lower-cased address and hashes the IP, then sends the thank-you email and joins the newsletter list", async () => {
    const s = services();
    expect(await signUp(input, s, later)).toEqual({ status: "success" });
    await work;
    const saved = s.join.mock.calls[0]![0];
    expect(saved).toMatchObject({ email: "ana@example.com", role: "owner" });
    expect(saved.ipKey).not.toContain("203");
    const [to, email, onceKey] = s.send.mock.calls[0]! as [string, Email, string];
    expect([to, onceKey]).toEqual(["ana@example.com", `welcome/${id}`]);
    expect(email.subject).toBe("Thanks for joining the CODAQ family");
    expect(email.html).toContain(`/unsubscribe?token=${unsubscribeToken(secret, id)}`);
    expect(email.html).toContain("/thank-you-puppy.png");
    expect(s.subscribe).toHaveBeenCalledWith("ana@example.com");
    expect(s.mark.mock.calls).toEqual([[id, "welcome"], [id, "newsletter"]]);
  });

  it("is a success once saved: an email that fails is left open for the daily job", async () => {
    const s = services({ send: vi.fn(fails) });
    expect(await signUp(input, s, later)).toEqual({ status: "success" });
    await work;
    expect(s.mark.mock.calls).toEqual([[id, "newsletter"]]);
  });

  it("answers the same for an address already on the list, and only reminds it", async () => {
    const s = services({ join: async () => ({ outcome: "already_joined", id }) });
    expect(await signUp(input, s, later)).toEqual({ status: "success" });
    await work;
    expect((s.send.mock.calls[0]![1]).subject).toBe("You’re already in the CODAQ family");
    expect(s.subscribe).not.toHaveBeenCalled();
    expect(s.mark).not.toHaveBeenCalled();
  });

  it("stops before anything is saved when the address, trap field or spam check is bad", async () => {
    const s = services({ passesSpamCheck: vi.fn(async () => false) });
    const refused = { status: "error", reason: "spam_check" };
    expect((await signUp({ ...input, email: "no" }, s, later)).status).toBe("invalid");
    expect(await signUp({ ...input, trap: "https://spam.example" }, services({ join: s.join }), later)).toEqual(refused);
    expect(await signUp({ ...input, spamToken: null }, s, later)).toEqual(refused);
    expect(await signUp(input, s, later)).toEqual(refused);
    expect(s.join).not.toHaveBeenCalled();
    expect(work).toBeUndefined();
  });

  it("works without Turnstile", async () => {
    expect(await signUp({ ...input, spamToken: null }, services({ passesSpamCheck: null }), later)).toEqual({ status: "success" });
  });

  it("sends nothing when limited", async () => {
    const s = services({ join: async () => ({ outcome: "limited" }) });
    expect(await signUp(input, s, later)).toEqual({ status: "limited" });
    expect(work).toBeUndefined();
  });

  it.each(["passesSpamCheck", "join"] as const)("never reports success when %s fails", async (step) => {
    expect(await signUp(input, services({ [step]: fails }), later)).toEqual({ status: "error", reason: "server" });
    expect(log).toHaveBeenCalledOnce();
    expect(work).toBeUndefined();
  });
});

describe("afterwards", () => {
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
