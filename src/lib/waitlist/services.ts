import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { Resend } from "resend";
import * as z from "zod/mini";
import { site } from "@/config/site";
import type { WaitlistEnv } from "./env";
import { newsletterSegment } from "./options";
import type { WaitlistServices } from "./service";

const timeoutMs = 8000;

class ServiceError extends Error {
  constructor(name: string) {
    super(name);
    this.name = name;
  }
}

const beginRows = z.array(
  z.union([
    z.object({ outcome: z.literal("limited"), entry_id: z.null() }),
    z.object({ outcome: z.enum(["pending", "already_confirmed"]), entry_id: z.string() }),
  ]),
);
const confirmRows = z.array(z.object({ entry_id: z.string(), entry_email: z.string() }));
const findRows = z.array(z.object({ entry_email: z.string(), on_newsletter: z.boolean() }));
const unfinishedRows = z.array(
  z.object({ entry_id: z.string(), entry_email: z.string(), welcomed: z.boolean(), on_newsletter: z.boolean() }),
);

/** Waits for Resend, with a time limit. An answer that is not a clear yes is an error. */
async function answer<T>(what: string, asked: Promise<{ data: T | null; error: { name: string } | null }>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ServiceError(`resend ${what} timeout`)), timeoutMs);
  });
  try {
    const { data, error } = await Promise.race([asked, timeout]);
    if (error || !data) throw new ServiceError(`resend ${what} ${error?.name ?? "gave nothing"}`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/** Neon, Resend and Cloudflare Turnstile. */
export function connect(env: WaitlistEnv): WaitlistServices {
  const resend = new Resend(env.RESEND_API_KEY);
  let sql: NeonQueryFunction<false, false> | undefined;

  const call = async (text: string, values: unknown[] = []): Promise<unknown> => {
    try {
      sql ??= neon(env.DATABASE_URL);
      return await sql.query(text, values, {
        fetchOptions: { signal: AbortSignal.timeout(timeoutMs), cache: "no-store" },
      });
    } catch (error) {
      // Neon's own message can hold an address or the connection string, so only the code goes on.
      const code = (error as { code?: unknown } | null)?.code;
      throw new ServiceError(`database ${typeof code === "string" ? code : "unreachable"}`);
    }
  };

  /** The newsletter list in Resend. Made the first time it is needed. */
  let segment: Promise<string> | undefined;
  const segmentId = () =>
    (segment ??= (async () => {
      const { data } = await answer("segments", resend.segments.list({ limit: 100 }));
      const found = data.find(({ name }) => name === newsletterSegment);
      return (found ?? (await answer("segment", resend.segments.create({ name: newsletterSegment })))).id;
    })());

  return {
    secret: env.WAITLIST_SECRET,

    async passesSpamCheck(token, ip) {
      const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token, ...(ip ? { remoteip: ip } : {}) }),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
      if (response.status >= 500) throw new ServiceError(`turnstile ${response.status}`);
      const body: unknown = await response.json();
      return z.object({ success: z.boolean() }).parse(body).success;
    },

    async begin(input) {
      const data = await call("select * from public.waitlist_begin($1, $2, $3, $4, $5, $6)", [
        input.email,
        input.role,
        input.tokenHash,
        input.consentVersion,
        input.emailKey,
        input.ipKey,
      ]);
      const row = beginRows.parse(data)[0];
      if (!row) throw new ServiceError("database returned nothing");
      return row.outcome === "limited" ? { outcome: "limited" } : { outcome: row.outcome, id: row.entry_id };
    },

    async confirm(tokenHash) {
      const row = confirmRows.parse(await call("select * from public.waitlist_confirm($1)", [tokenHash]))[0];
      return row ? { id: row.entry_id, email: row.entry_email } : null;
    },

    async find(id) {
      const row = findRows.parse(await call("select * from public.waitlist_find($1)", [id]))[0];
      return row ? { email: row.entry_email, onNewsletter: row.on_newsletter } : null;
    },

    async unfinished(limit) {
      const rows = unfinishedRows.parse(await call("select * from public.waitlist_unfinished($1)", [limit]));
      return rows.map((row) => ({
        id: row.entry_id,
        email: row.entry_email,
        welcomed: row.welcomed,
        onNewsletter: row.on_newsletter,
      }));
    },

    async mark(id, step) {
      await call("select public.waitlist_mark($1, $2)", [id, step]);
    },

    async remove(id) {
      await call("select public.waitlist_remove($1)", [id]);
    },

    async cleanUp() {
      await call("select public.waitlist_cleanup()");
    },

    async send(to, email, onceKey) {
      await answer(
        "email",
        resend.emails.send(
          {
            from: `CODAQ <${site.senderAddress}>`,
            to,
            replyTo: site.contactEmail,
            subject: email.subject,
            html: email.html,
            text: email.text,
            headers: { "List-Unsubscribe": `<${email.unsubscribeUrl}>` },
          },
          onceKey ? { idempotencyKey: onceKey } : undefined,
        ),
      );
    },

    async subscribe(email) {
      const id = await segmentId();
      try {
        await answer("contact", resend.contacts.create({ email, unsubscribed: false, segments: [{ id }] }));
      } catch {
        // Resend may know the address already, from an earlier sign-up or another list.
        await answer("contact update", resend.contacts.update({ email, unsubscribed: false }));
        await answer("contact segment", resend.contacts.segments.add({ email, segmentId: id }));
      }
    },

    async unsubscribe(email) {
      try {
        await answer("contact removal", resend.contacts.remove({ email }));
      } catch (error) {
        if (!(error instanceof ServiceError && error.name.endsWith("not_found"))) throw error;
      }
    },
  };
}
