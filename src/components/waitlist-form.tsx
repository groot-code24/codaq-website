"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { loadTurnstile } from "@/lib/turnstile";
import { joinWaitlist } from "@/lib/waitlist/actions";
import { consentText, roles, type SignupResult } from "@/lib/waitlist/options";

/** The Zod schema, fetched when the form comes close instead of with the page. */
const loadSchema = () => import("@/lib/waitlist/schema");

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const spamCheckWaitMs = 12_000;
/** Cloudflare's full-width check is never narrower than this, so smaller phones get the compact one. */
const flexibleMinWidth = 300;

const problems = {
  limited: "That’s a lot of tries. Please wait an hour, then try again.",
  not_configured: "Sign-up isn’t switched on yet, so nothing was saved. Please come back soon.",
  spam_check: "We couldn’t check that you’re a person. Turn off any script blocker for this page, then try again.",
  server: "Something went wrong on our side, so you’re not on the list yet. Please try again.",
} as const;

export function WaitlistForm({ contactEmail }: { contactEmail: string }) {
  const [result, setResult] = useState<SignupResult | null>(null);
  const [sending, startSending] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const spamToken = useRef<string | null>(null);

  const prepareSpamCheck = useCallback(async () => {
    if (!siteKey || !widget.current || widgetId.current) return;
    try {
      const api = await loadTurnstile();
      if (!widget.current || widgetId.current) return;
      widgetId.current = api.render(widget.current, {
        sitekey: siteKey,
        appearance: "interaction-only",
        size: widget.current.clientWidth < flexibleMinWidth ? "compact" : "flexible",
        theme: "light",
        callback: (token) => (spamToken.current = token),
        "expired-callback": () => (spamToken.current = null),
        "error-callback": () => {
          spamToken.current = null;
          return true;
        },
      });
    } catch {
      // Reported when the visitor submits; a later try loads the script again.
    }
  }, []);

  useEffect(() => {
    if (!form.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        void prepareSpamCheck();
        loadSchema().catch(() => undefined);
      },
      { rootMargin: "200px" },
    );
    observer.observe(form.current);
    return () => {
      observer.disconnect();
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [prepareSpamCheck]);

  useEffect(() => {
    if (result?.status === "success") done.current?.focus();
    if (result?.status === "invalid") email.current?.focus();
  }, [result]);

  const waitForSpamToken = async (): Promise<string | null> => {
    await prepareSpamCheck();
    if (!widgetId.current) return null;
    const end = Date.now() + spamCheckWaitMs;
    while (!spamToken.current && Date.now() < end) await new Promise((r) => setTimeout(r, 100));
    return spamToken.current;
  };

  const submit = async (data: FormData) => {
    try {
      const { emailProblem } = await loadSchema();
      const problem = emailProblem({ email: data.get("email"), role: data.get("role") });
      if (problem) {
        setResult({ status: "invalid", message: problem });
        return;
      }
    } catch {
      // The check could not be loaded. The server makes the same one.
    }
    setResult(null);
    if (siteKey) {
      const token = await waitForSpamToken();
      if (!token) {
        setResult({ status: "error", reason: "spam_check" });
        return;
      }
      data.set("spam-token", token);
    }
    let next: SignupResult;
    try {
      next = await joinWaitlist(data);
    } catch {
      next = { status: "error", reason: "server" };
    }
    // Each token works once.
    spamToken.current = null;
    if (next.status !== "success" && widgetId.current) window.turnstile?.reset(widgetId.current);
    setResult(next);
  };

  // Handled here so that React does not clear the form: a typed address survives an error.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const data = new FormData(event.currentTarget);
    startSending(() => submit(data));
  };

  if (result?.status === "success") {
    return (
      <div role="status" className="mx-auto max-w-[34rem] rounded-media bg-cream px-6 py-8 text-navy sm:px-10 sm:py-10">
        <h3
          ref={done}
          tabIndex={-1}
          className="text-[clamp(1.6rem,3vw,2.25rem)] leading-[1.08] font-extrabold tracking-[-0.03em] outline-none"
        >
          Check your inbox to confirm your place.
        </h3>
        <p className="mt-3">The link works for 48 hours. If you can&rsquo;t see the email, look in your spam folder.</p>
      </div>
    );
  }

  const fieldError = result?.status === "invalid" ? result.message : null;
  const formError =
    result?.status === "limited" ? problems.limited : result?.status === "error" ? problems[result.reason] : null;
  const field = "min-h-13 w-full rounded-button bg-cream px-4 text-[1.0625rem] text-navy";

  return (
    <>
      <noscript>
        <p className="mb-6 text-center">
          The sign-up form needs JavaScript. You can also write to{" "}
          <a className="link" href={`mailto:${contactEmail}`}>
            {contactEmail}
          </a>
          .
        </p>
      </noscript>
      <form
        ref={form}
        action={submit}
        onSubmit={onSubmit}
        noValidate
        aria-label="Join the waitlist"
        aria-busy={sending}
        className="js-only mx-auto max-w-[34rem] text-left"
      >
        <label htmlFor="email" className="mb-2 block font-semibold">
          Email
        </label>
        <input
          ref={email}
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={320}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? "email-error" : undefined}
          onChange={() => fieldError && setResult(null)}
          className={`${field} ${fieldError ? "ring-4 ring-coral" : ""}`}
        />
        <p id="email-error" role="alert" className={fieldError ? "mt-2 font-semibold" : ""}>
          {fieldError}
        </p>

        <label htmlFor="role" className="mt-4 mb-2 block font-semibold">
          I am a... <span className="font-normal">(optional)</span>
        </label>
        <div className="relative">
          <select id="role" name="role" defaultValue="" className={`${field} cursor-pointer appearance-none pr-12`}>
            <option value="">Choose one</option>
            {Object.entries(roles).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-navy">
            <path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div ref={widget} className="mt-4 empty:mt-0" />

        <button
          type="submit"
          aria-disabled={sending}
          className="btn mt-5 min-h-14 w-full bg-navy text-[1.1875rem] text-cream aria-disabled:cursor-wait aria-disabled:opacity-80"
        >
          {sending ? "Sending..." : "Join the waitlist"}
        </button>
        <p className="sr-only" role="status">
          {sending ? "Sending your details" : ""}
        </p>
        <div role="alert">
          {formError && <p className="mt-4 rounded-button bg-cream px-4 py-3 font-semibold text-navy">{formError}</p>}
        </div>
        <p className="mt-4 text-center text-base">
          {consentText}{" "}
          <Link href="/privacy" prefetch={false} className="link">
            How we use your details
          </Link>
        </p>
      </form>
    </>
  );
}
