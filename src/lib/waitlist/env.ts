import "server-only";

const names = ["DATABASE_URL", "RESEND_API_KEY", "WAITLIST_SECRET"] as const;

export type WaitlistEnv = Record<(typeof names)[number], string> & {
  /** Set only when both Turnstile keys are there: with one of them, nobody could pass the check. */
  TURNSTILE_SECRET_KEY: string | null;
};

/** Returns null, and says in the server log which names are missing. Never logs a value. */
export function readEnv(source: Record<string, string | undefined> = process.env): WaitlistEnv | null {
  const missing: string[] = names.filter((name) => !source[name]);
  if ((source.WAITLIST_SECRET ?? "").length < 32 && !missing.includes("WAITLIST_SECRET")) {
    missing.push("WAITLIST_SECRET (needs 32 characters or more)");
  }
  if (missing.length > 0) {
    console.error(`Waitlist is not configured. Missing environment variables: ${missing.join(", ")}`);
    return null;
  }
  const needed = Object.fromEntries(names.map((name) => [name, source[name]])) as Record<(typeof names)[number], string>;
  return {
    ...needed,
    TURNSTILE_SECRET_KEY: (source.NEXT_PUBLIC_TURNSTILE_SITE_KEY && source.TURNSTILE_SECRET_KEY) || null,
  };
}
