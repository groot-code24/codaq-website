import { spawn } from "node:child_process";
import { createServer, type IncomingMessage } from "node:http";
import type { Results } from "@electric-sql/pglite";
import { emptyDatabase } from "./database.ts";
import { secrets, servicesPort } from "./env.mjs";

/**
 * Stand-ins for Neon, Resend and Cloudflare. Neon's part is a real Postgres in memory behind Neon's
 * own web protocol, and the real "npm run build" setup step makes its tables. The address decides
 * what goes wrong: "maildown...", "dbdown...", "listdown..." (first try only) and "slow...".
 */
const db = await emptyDatabase();
const emails: { to: string; subject: string; text: string; html: string }[] = [];
const sentOnce = new Set<string>();
const segments: { id: string; name: string }[] = [];
const contacts = new Map<string, { unsubscribed: boolean; segments: string[] }>();
const listFailures = new Set<string>();
let ready = false;

const body = async (request: IncomingMessage) => {
  let text = "";
  for await (const chunk of request) text += String(chunk);
  return JSON.parse(text || "{}") as Record<string, unknown>;
};

/** Neon sends every value as Postgres would print it. */
const printed = (value: unknown) =>
  value === null || value === undefined ? null
  : typeof value === "boolean" ? (value ? "t" : "f")
  : value instanceof Date ? value.toISOString()
  : String(value);
const asNeon = (result: Results<unknown[]>) => ({
  command: "SELECT",
  rowCount: result.rows.length,
  rowAsArray: true,
  fields: result.fields,
  rows: result.rows.map((row) => row.map(printed)),
});

createServer(async (request, response) => {
  const reply = (status: number, value: unknown) => {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(value));
  };
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    const path = decodeURIComponent(url.pathname);

    if (path === "/sql") {
      // The driver adds its own name after a "?".
      if (String(request.headers["neon-connection-string"]).split("?")[0] !== secrets.DATABASE_URL) return reply(401, { message: "no" });
      type Query = { query: string; params: unknown[] };
      const asked = (await body(request)) as unknown as Query & { queries?: Query[] };
      const all = asked.queries ?? [asked];
      if (all.some(({ params }) => params?.some((p) => String(p).startsWith("dbdown")))) {
        return reply(400, { code: "XX000", message: "down" });
      }
      if (all.some(({ params }) => params?.some((p) => String(p).startsWith("slow")))) await new Promise((r) => setTimeout(r, 1500));
      try {
        const results = await db.transaction(async (tx) => {
          const done = [];
          for (const { query, params } of all) done.push(asNeon(await tx.query<unknown[]>(query, params, { rowMode: "array" })));
          return done;
        });
        return reply(200, asked.queries ? { results } : results[0]);
      } catch (error) {
        return reply(400, { code: (error as { code?: string }).code, message: String(error) });
      }
    }

    if (path === "/emails" && request.method === "POST") {
      const mail = await body(request);
      const to = String(mail.to);
      if (to.startsWith("maildown")) return reply(422, { statusCode: 422, name: "validation_error", message: to });
      const once = request.headers["idempotency-key"];
      if (typeof once !== "string" || !sentOnce.has(once)) {
        if (typeof once === "string") sentOnce.add(once);
        emails.push({ to, subject: String(mail.subject), text: String(mail.text), html: String(mail.html) });
      }
      return reply(200, { id: crypto.randomUUID() });
    }
    if (path === "/segments" && request.method === "GET") return reply(200, { object: "list", data: segments, has_more: false });
    if (path === "/segments" && request.method === "POST") {
      const made = { id: crypto.randomUUID(), name: String((await body(request)).name) };
      segments.push(made);
      return reply(201, { object: "segment", ...made });
    }
    if (path === "/contacts" && request.method === "POST") {
      const contact = (await body(request)) as { email: string; unsubscribed: boolean; segments: { id: string }[] };
      if (contact.email.startsWith("listdown") && !listFailures.has(contact.email)) {
        listFailures.add(contact.email);
        return reply(500, { statusCode: 500, name: "internal_server_error", message: contact.email });
      }
      if (contacts.has(contact.email)) return reply(409, { statusCode: 409, name: "validation_error", message: "exists" });
      contacts.set(contact.email, { unsubscribed: contact.unsubscribed, segments: contact.segments.map(({ id }) => id) });
      return reply(201, { object: "contact", id: crypto.randomUUID() });
    }
    const [, email, segment] = /^\/contacts\/([^/]+)(?:\/segments\/([^/]+))?$/.exec(path) ?? [];
    if (email) {
      const contact = contacts.get(email);
      if (!contact) return reply(404, { statusCode: 404, name: "not_found", message: "Contact not found" });
      if (request.method === "DELETE") contacts.delete(email);
      if (request.method === "PATCH") contact.unsubscribed = Boolean((await body(request)).unsubscribed);
      if (request.method === "POST" && segment) contact.segments.push(segment);
      return reply(200, { object: "contact", id: crypto.randomUUID(), contact: email, deleted: request.method === "DELETE" });
    }

    if (path === "/turnstile/v0/siteverify") {
      return reply(200, { success: (await body(request)).response === "person" });
    }
    if (path === "/test/emails") {
      return reply(200, emails.filter((mail) => mail.to === url.searchParams.get("to")));
    }
    if (path === "/test/record") {
      const { rows } = await db.query("select * from public.waitlist where email = $1", [url.searchParams.get("email")]);
      return reply(200, rows);
    }
    if (path === "/test/contact") {
      const contact = contacts.get(url.searchParams.get("email") ?? "");
      const names = contact?.segments.map((id) => segments.find((s) => s.id === id)?.name);
      return reply(200, contact ? { unsubscribed: contact.unsubscribed, segments: names } : null);
    }
    if (path === "/test/age") {
      // Lets the daily job see a fresh sign-up as one from eleven minutes ago.
      await db.query("update public.waitlist set created_at = now() - interval '11 minutes' where email = $1", [
        url.searchParams.get("email"),
      ]);
      return reply(200, {});
    }
    return reply(ready ? 200 : 503, { ready });
  } catch (error) {
    return reply(500, { message: String(error) });
  }
}).listen(servicesPort, "127.0.0.1", () => {
  const preload = new URL("./redirect-fetch.mjs", import.meta.url).href;
  spawn(process.execPath, ["--import", preload, "scripts/setup.mjs", "--build"], {
    stdio: "inherit",
    env: { ...process.env, ...secrets, TEST_SERVICES_PORT: String(servicesPort) },
  }).on("exit", (code) => {
    if (code) process.exit(code);
    ready = true;
  });
});
