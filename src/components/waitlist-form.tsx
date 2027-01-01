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
  const [sentTo, setSentTo] = useState("");
  const [sending, startSending] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const spamToken = useRef<string | null>(null);
  const refocus = useRef(false);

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
    if (!result && refocus.current) {
      refocus.current = false;
      email.current?.focus();
      void prepareSpamCheck();
    }
  }, [result, prepareSpamCheck]);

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
      const problem = emailProblem({ email: data.get("email"), role: data.get("role") ?? "" });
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
    if (widgetId.current) {
      if (next.status === "success") {
        // The form goes away, and its check with it. "Use another address" makes a new one.
        window.turnstile?.remove(widgetId.current);
        widgetId.current = undefined;
      } else window.turnstile?.reset(widgetId.current);
    }
    if (next.status === "success") setSentTo(String(data.get("email")).trim());
    setResult(next);
  };

  // Handled here so that React does not clear the form: a typed address survives an error.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const data = new FormData(event.currentTarget);
    startSending(() => submit(data));
  };

  const card =
    "mx-auto w-full max-w-[36rem] rounded-media bg-cream p-5 text-navy shadow-soft [--focus:var(--color-blue)] sm:p-8 lg:mr-0";

  if (result?.status === "success") {
    return (
      <div role="status" className={card}>
        <svg viewBox="0 0 48 48" aria-hidden="true" className="mb-5 size-14 text-blue">
          <rect x="4" y="10" width="40" height="28" rx="5" fill="currentColor" />
          <path d="M9 16l15 11 15-11" fill="none" stroke="var(--color-cream)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h3
          ref={done}
          tabIndex={-1}
          className="text-[clamp(1.6rem,3vw,2.25rem)] leading-[1.08] font-extrabold tracking-[-0.03em] outline-none"
        >
          Check your inbox to confirm your place.
        </h3>
        <p className="mt-4">
          We sent a link to <strong className="wrap-anywhere">{sentTo}</strong>. Open it and press the button there: that books
          your place.
        </p>
        <p className="mt-3">The link works for 48 hours. If you can&rsquo;t see the email, look in your spam folder.</p>
        <button
          type="button"
          onClick={() => {
            refocus.current = true;
            setResult(null);
          }}
          className="link mt-3 min-h-11 cursor-pointer font-semibold"
        >
          Use another address
        </button>
      </div>
    );
  }

  const fieldError = result?.status === "invalid" ? result.message : null;
  const formError =
    result?.status === "limited" ? problems.limited : result?.status === "error" ? problems[result.reason] : null;

  return (
    <div className={card}>
      <noscript>
        <p>
          The sign-up form needs JavaScript. You can also write to{" "}
          <a className="link wrap-anywhere" href={`mailto:${contactEmail}`}>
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
        className="js-only"
      >
        <label htmlFor="email" className="mb-2 block text-[1.1875rem] font-bold">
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
          enterKeyHint="send"
          required
          maxLength={320}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? "email-error" : undefined}
          onChange={() => fieldError && setResult(null)}
          className={`min-h-14 w-full rounded-button border-2 bg-white px-4 text-[1.125rem] text-navy ${
            fieldError ? "border-coral ring-2 ring-coral" : "border-navy/55 hover:border-navy"
          }`}
        />
        <p id="email-error" role="alert" className={fieldError ? "mt-2 font-semibold" : ""}>
          {fieldError}
        </p>

        <fieldset className="mt-6">
          <legend className="mb-3 text-[1.1875rem] font-bold">
            I am a... <span className="text-base font-normal">(optional)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(roles).map(([value, label]) => (
              <label key={value} className="relative cursor-pointer">
                <input type="radio" name="role" value={value} className="peer sr-only" />
                <span className="flex min-h-11 items-center rounded-button border-2 border-navy/55 px-3.5 text-base leading-tight font-semibold transition-colors duration-150 peer-checked:border-blue peer-checked:bg-blue peer-checked:text-cream peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-blue hover:border-navy motion-reduce:transition-none">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div ref={widget} className="mt-5 empty:mt-0" />

        <button
          type="submit"
          aria-disabled={sending}
          className="btn mt-6 min-h-14 w-full bg-blue text-[1.1875rem] text-cream hover:bg-deep-blue aria-disabled:cursor-wait aria-disabled:opacity-80"
        >
          {sending ? "Sending..." : "Join the waitlist"}
        </button>
        <p className="sr-only" role="status">
          {sending ? "Sending your details" : ""}
        </p>
        <div role="alert">
          {formError && <p className="mt-4 rounded-button bg-navy px-4 py-3 font-semibold text-cream">{formError}</p>}
        </div>
        <p className="mt-5 text-base leading-snug">
          {consentText}{" "}
          <Link href="/privacy" prefetch={false} className="link">
            How we use your details
          </Link>
        </p>
      </form>
    </div>
  );
}
