// npm run setup: makes the database tables and checks every secret. Safe to run again.
// With --build (part of npm run build, so of every deployment) it only makes the tables.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { migrate } from "./migrate.mjs";

const building = process.argv.includes("--build");
const env = process.env;

if (!building && existsSync(".env")) {
  const text = readFileSync(".env", "utf8");
  if (/^WAITLIST_SECRET=[ \t]*$/m.test(text)) {
    writeFileSync(".env", text.replace(/^WAITLIST_SECRET=[ \t]*$/m, `WAITLIST_SECRET=${randomBytes(32).toString("base64url")}`));
    console.log("made  WAITLIST_SECRET, saved in .env. Use the same value in Vercel.");
  }
}
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

let failed = false;
const ok = (text) => console.log(`ok    ${text}`);
const fix = (text) => {
  failed = true;
  console.log(`FIX   ${text}`);
};

// Database. Messages never include the connection string: it holds the password.
if (!env.DATABASE_URL) {
  if (building) console.log("DATABASE_URL is not set, so no tables were made. Sign-up stays off until it is.");
  else fix("DATABASE_URL is empty. Neon > your project > Connect > copy the connection string.");
} else {
  try {
    let sql;
    try {
      sql = neon(env.DATABASE_URL);
    } catch {
      throw new Error("the value is not a Postgres address. It should start with postgresql://");
    }
    // A sleeping database or a short network gap must not stop a deployment. Migrating twice is safe.
    let ran;
    for (let tries = 1; !ran; tries++) {
      try {
        ran = await migrate(sql);
      } catch (error) {
        if (tries === 4 || !/fetch failed/.test(String(error?.message))) throw error;
        await new Promise((resolve) => setTimeout(resolve, tries * 1500));
      }
    }
    ok(`Neon database: ${ran.length ? `ran ${ran.join(", ")}` : "tables are up to date"}`);
  } catch (error) {
    fix(`DATABASE_URL: ${String(error?.message ?? error).replaceAll(env.DATABASE_URL, "[hidden]")}`);
  }
}
if (!building) {
  await checkSecrets();
  console.log(failed ? "\nFix the lines above, then run npm run setup again." : "\nEverything is ready.");
}
// Not process.exit(): on Windows, Node can crash when it is cut off right after a request.
process.exitCode = failed ? 1 : 0;

async function checkSecrets() {
  if ((env.WAITLIST_SECRET ?? "").length < 32) fix("WAITLIST_SECRET needs 32 characters or more.");
  else ok("WAITLIST_SECRET");

  const ask = async (url, init) => {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
    return { status: response.status, body: await response.json().catch(() => ({})) };
  };

  // Resend
  const { site } = await import("../src/config/site.ts");
  const sendingDomain = site.senderAddress.split("@")[1];
  if (!env.RESEND_API_KEY) fix("RESEND_API_KEY is empty. Resend > API keys > create one with Full access.");
  else {
    try {
      const { status, body } = await ask("https://api.resend.com/domains", {
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}` },
      });
      const domain = body.data?.find((d) => d.name === sendingDomain);
      if (body.name === "restricted_api_key") fix("RESEND_API_KEY can only send. Thank-you emails go out, but nobody is added to the newsletter list. Create a key with Full access.");
      else if (status !== 200) fix(`RESEND_API_KEY was refused (${status}).`);
      else if (!domain) fix(`Resend does not know ${sendingDomain} yet. Resend > Domains > Add domain.`);
      else if (domain.status !== "verified") fix(`${sendingDomain} is "${domain.status}" in Resend. Add its DNS records and wait for "verified".`);
      else ok(`Resend: full access, ${sendingDomain} is verified`);
    } catch {
      fix("Resend could not be reached. Try again.");
    }
  }

  // Turnstile. A made-up visitor token is refused either way, but a wrong secret is named.
  if (!env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !env.TURNSTILE_SECRET_KEY) {
    console.log("note  The Turnstile keys are empty. Sign-up works, with less protection against fake sign-ups.");
    return;
  }
  if (!env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) fix("NEXT_PUBLIC_TURNSTILE_SITE_KEY is empty. Cloudflare > Turnstile > your widget.");
  else ok("NEXT_PUBLIC_TURNSTILE_SITE_KEY is filled in (only a real sign-up can prove it)");
  if (!env.TURNSTILE_SECRET_KEY) fix("TURNSTILE_SECRET_KEY is empty. Cloudflare > Turnstile > your widget.");
  else {
    try {
      const { body } = await ask("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: "setup-check" }),
      });
      if (body["error-codes"]?.some((code) => code.endsWith("input-secret"))) fix("TURNSTILE_SECRET_KEY is wrong.");
      else ok("Cloudflare Turnstile secret");
    } catch {
      fix("Cloudflare could not be reached. Try again.");
    }
  }
}
