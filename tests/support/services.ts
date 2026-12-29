import { createServer, type IncomingMessage } from "node:http";
import { openDatabase } from "./database.ts";
import { servicesPort } from "./env.mjs";

/**
 * Stand-ins for Supabase, Resend and Cloudflare. Supabase's part runs the real migration in a
 * real Postgres, as the service role. The address decides what goes wrong: "maildown...",
 * "dbdown..." and "slow...".
 */
const db = await openDatabase();
await db.exec("set role service_role");
const emails: { to: string; subject: string; text: string; html: string }[] = [];

const body = async (request: IncomingMessage) => {
  let text = "";
  for await (const chunk of request) text += String(chunk);
  return JSON.parse(text || "{}") as Record<string, unknown>;
};

const parameters: Record<string, string[]> = {
  waitlist_begin: ["p_email", "p_role", "p_token_hash", "p_consent_version", "p_email_key", "p_ip_key"],
  waitlist_confirm: ["p_token_hash"],
  waitlist_remove: ["p_id"],
};

createServer(async (request, response) => {
  const reply = (status: number, value: unknown) => {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(value));
  };
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    const name = /^\/rest\/v1\/rpc\/(\w+)$/.exec(url.pathname)?.[1];

    if (name) {
      const names = parameters[name];
      if (!names || request.headers.apikey !== "test-supabase-key") return reply(401, { message: "no" });
      const input = await body(request);
      if (String(input.p_email).startsWith("dbdown")) return reply(500, { code: "XX000", message: "down" });
      const args = names.map((p, i) => `${p} => $${i + 1}`).join(", ");
      const { rows } = await db.query<Record<string, unknown>>(
        `select * from public.${name}(${args})`,
        names.map((p) => input[p]),
      );
      return reply(200, name === "waitlist_begin" ? rows : (rows[0]?.[name] || rows[0]?.[name] === false ? rows[0][name] : null));
    }
    if (url.pathname === "/emails" && request.method === "POST") {
      const mail = await body(request);
      const to = String(mail.to);
      if (to.startsWith("maildown")) return reply(422, { statusCode: 422, name: "validation_error", message: to });
      if (to.startsWith("slow")) await new Promise((r) => setTimeout(r, 1500));
      emails.push({ to, subject: String(mail.subject), text: String(mail.text), html: String(mail.html) });
      return reply(200, { id: crypto.randomUUID() });
    }
    if (url.pathname === "/turnstile/v0/siteverify") {
      return reply(200, { success: (await body(request)).response === "person" });
    }
    if (url.pathname === "/test/emails") {
      return reply(200, emails.filter((mail) => mail.to === url.searchParams.get("to")));
    }
    if (url.pathname === "/test/record") {
      const { rows } = await db.query("select * from public.waitlist where email = $1", [url.searchParams.get("email")]);
      return reply(200, rows);
    }
    return reply(200, { ready: true });
  } catch (error) {
    return reply(500, { message: String(error) });
  }
}).listen(servicesPort, "127.0.0.1");
