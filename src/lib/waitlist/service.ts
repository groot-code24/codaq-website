import "server-only";
import { hashToken, keyedHash, looksLikeToken, newToken, readUnsubscribeToken, unsubscribeToken } from "./crypto";
import { alreadyConfirmedEmail, confirmationEmail, type Email } from "./email";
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

/** The outside world. Every method throws if it did not clearly succeed. */
export interface WaitlistServices {
  secret: string;
  passesSpamCheck(token: string, ip: string | null): Promise<boolean>;
  begin(input: BeginInput): Promise<BeginOutcome>;
  confirm(tokenHash: string): Promise<boolean>;
  remove(id: string): Promise<void>;
  send(to: string, email: Email): Promise<void>;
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

export async function confirmPlace(token: unknown, services: WaitlistServices): Promise<LinkResult> {
  if (!looksLikeToken(token)) return "bad_link";
  try {
    return (await services.confirm(hashToken(token))) ? "done" : "bad_link";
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
    await services.remove(id);
    return "done";
  } catch (error) {
    logFailure("removing", error);
    return "error";
  }
}
