import { readEnv } from "@/lib/waitlist/env";
import { finishLeftovers } from "@/lib/waitlist/service";
import { connect } from "@/lib/waitlist/services";

/**
 * Once a day (see vercel.json): deletes what is too old, and repeats thank-you emails and newsletter
 * sign-ups that failed. Calling it more often changes nothing. Set CRON_SECRET to let only Vercel in.
 */
export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const env = readEnv();
  const done = env ? await finishLeftovers(connect(env)) : false;
  return new Response(done ? "OK" : "Failed", { status: done ? 200 : 500, headers: { "cache-control": "no-store" } });
}
