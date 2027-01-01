import "server-only";
import { hashToken, keyedHash, looksLikeToken, newToken, readUnsubscribeToken, unsubscribeToken } from "./crypto";
import { alreadyConfirmedEmail, confirmationEmail, welcomeEmail, type Email } from "./email";
import { consentVersion, type Role, type SignupResult } from "./options";
import { emailProblem, signupSchema } from "./schema";

export interface BeginInput {
  email: string;
  role: Role | null;
  tokenHash: string;
  consentVersion: string;
  emailKey: string;
  ipKey: string;
}
export type BeginOutcome = { outcome: "limited" } | { outcome: "pending" | "already_confirmed"; id: string };

export interface Member {
  id: string;
  email: string;
}
export type Step = "welcome" | "newsletter";

/** The outside world. Every method throws if it did not clearly succeed. */
export interface WaitlistServices {
  secret: string;
  passesSpamCheck(token: string, ip: string | null): Promise<boolean>;
  begin(input: BeginInput): Promise<BeginOutcome>;
  confirm(tokenHash: string): Promise<Member | null>;
  find(id: string): Promise<{ email: string; onNewsletter: boolean } | null>;
  unfinished(limit: number): Promise<(Member & { welcomed: boolean; onNewsletter: boolean })[]>;
  mark(id: string, step: Step): Promise<void>;
  remove(id: string): Promise<void>;
  cleanUp(): Promise<void>;
  /** With a key, sending the same email again within a day does nothing. */
  send(to: string, email: Email, onceKey?: string): Promise<void>;
  /** Adds the address to the newsletter and offers list. */
  subscribe(email: string): Promise<void>;
  /** Takes the address off that list. Not being on it counts as done. */
  unsubscribe(email: string): Promise<void>;
}

/** Logs what failed, never the message: database and mail errors can contain an address. */
function logFailure(step: string, error: unknown) {
  console.error(`Waitlist: ${step} failed (${error instanceof Error ? error.name : "unknown error"})`);
}

export async function signUp(
  input: { email: unknown; role: unknown; spamToken: unknown; ip: string | null },
  services: WaitlistServices,
): Promise<SignupResult> {
  const fields = { email: input.email, role: input.role ?? "" };
  const parsed = signupSchema.safeParse(fields);
  if (!parsed.success) {
    return { status: "invalid", message: emailProblem(fields) ?? "Check the form and try again." };
  }
  const { email, role } = parsed.data;
  const { secret } = services;

  try {
    const token = typeof input.spamToken === "string" ? input.spamToken : "";
    if (!token || !(await services.passesSpamCheck(token, input.ip))) {
      return { status: "error", reason: "spam_check" };
    }
  } catch (error) {
    logFailure("spam check", error);
    return { status: "error", reason: "server" };
  }

  const token = newToken();
  let begun: BeginOutcome;
  try {
    begun = await services.begin({
      email,
      role,
      tokenHash: hashToken(token),
      consentVersion,
      emailKey: keyedHash(secret, "email", email),
      ipKey: keyedHash(secret, "ip", input.ip ?? "unknown"),
    });
  } catch (error) {
    logFailure("saving", error);
    return { status: "error", reason: "server" };
  }
  if (begun.outcome === "limited") return { status: "limited" };

  try {
    const leave = unsubscribeToken(secret, begun.id);
    await services.send(
      email,
      begun.outcome === "pending" ? confirmationEmail(token, leave) : alreadyConfirmedEmail(leave),
    );
  } catch (error) {
    logFailure("sending email", error);
    return { status: "error", reason: "server" };
  }
  return { status: "success" };
}

export type LinkResult = "idle" | "done" | "bad_link" | "error";

/** The "place booked" email and the newsletter list. What fails is tried again by the daily job. */
export async function finish({ id, email }: Member, services: WaitlistServices, steps: Step[] = ["welcome", "newsletter"]) {
  let complete = true;
  for (const step of steps) {
    try {
      if (step === "welcome") {
        await services.send(email, welcomeEmail(unsubscribeToken(services.secret, id)), `welcome/${id}`);
      } else {
        await services.subscribe(email);
      }
      await services.mark(id, step);
    } catch (error) {
      logFailure(step, error);
      complete = false;
    }
  }
  return complete;
}

/** The daily job. True when nothing went wrong. */
export async function finishLeftovers(services: WaitlistServices): Promise<boolean> {
  let complete = true;
  try {
    await services.cleanUp();
    for (const { welcomed, onNewsletter, ...member } of await services.unfinished(50)) {
      const steps: Step[] = [...(welcomed ? [] : ["welcome" as const]), ...(onNewsletter ? [] : ["newsletter" as const])];
      if (!(await finish(member, services, steps))) complete = false;
    }
  } catch (error) {
    logFailure("daily job", error);
    return false;
  }
  return complete;
}

/** `later` runs the emails after the visitor has their answer. */
export async function confirmPlace(
  token: unknown,
  services: WaitlistServices,
  later: (work: () => Promise<unknown>) => void,
): Promise<LinkResult> {
  if (!looksLikeToken(token)) return "bad_link";
  try {
    const member = await services.confirm(hashToken(token));
    if (!member) return "bad_link";
    later(() => finish(member, services));
    return "done";
  } catch (error) {
    logFailure("confirming", error);
    return "error";
  }
}

/** Already removed counts as done, so pressing twice is never an error. */
export async function leaveList(token: unknown, services: WaitlistServices): Promise<LinkResult> {
  const id = readUnsubscribeToken(services.secret, token);
  if (!id) return "bad_link";
  try {
    const found = await services.find(id);
    if (found) {
      // The newsletter list goes first: if that fails, the record stays, so the visitor can try again.
      try {
        await services.unsubscribe(found.email);
      } catch (error) {
        if (found.onNewsletter) throw error;
        logFailure("newsletter removal", error);
      }
      await services.remove(id);
    }
    return "done";
  } catch (error) {
    logFailure("removing", error);
    return "error";
  }
}
