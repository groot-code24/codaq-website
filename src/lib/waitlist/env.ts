import "server-only";

const names = [
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "RESEND_API_KEY",
  "TURNSTILE_SECRET_KEY",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "WAITLIST_SECRET",
] as const;

export type WaitlistEnv = Record<(typeof names)[number], string>;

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
  return Object.fromEntries(names.map((name) => [name, source[name]])) as WaitlistEnv;
}
