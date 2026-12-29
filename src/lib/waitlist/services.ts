import "server-only";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import * as z from "zod/mini";
import { site } from "@/config/site";
import type { WaitlistEnv } from "./env";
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

/** Supabase, Resend and Cloudflare Turnstile. */
export function connect(env: WaitlistEnv): WaitlistServices {
  const db = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) }) },
  });
  const call = async (name: string, args: Record<string, unknown>): Promise<unknown> => {
    const { data, error } = await db.rpc(name, args);
    if (error) throw new ServiceError(`database ${error.code || "unreachable"}`);
    return data;
  };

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
      const data = await call("waitlist_begin", {
        p_email: input.email,
        p_role: input.role,
        p_token_hash: input.tokenHash,
        p_consent_version: input.consentVersion,
        p_email_key: input.emailKey,
        p_ip_key: input.ipKey,
      });
      const row = beginRows.parse(data)[0];
      if (!row) throw new ServiceError("database returned nothing");
      return row.outcome === "limited" ? { outcome: "limited" } : { outcome: row.outcome, id: row.entry_id };
    },

    async confirm(tokenHash) {
      return z.boolean().parse(await call("waitlist_confirm", { p_token_hash: tokenHash }));
    },

    async remove(id) {
      await call("waitlist_remove", { p_id: id });
    },

    async send(to, email) {
      const sending = new Resend(env.RESEND_API_KEY).emails.send({
        from: `CODAQ <${site.senderAddress}>`,
        to,
        replyTo: site.contactEmail,
        subject: email.subject,
        html: email.html,
        text: email.text,
        headers: { "List-Unsubscribe": `<${email.unsubscribeUrl}>` },
      });
      const timeout = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new ServiceError("resend timeout")), timeoutMs).unref();
      });
      const { data, error } = await Promise.race([sending, timeout]);
      if (error || !data?.id) throw new ServiceError(`resend ${error?.name ?? "gave no id"}`);
    },
  };
}
