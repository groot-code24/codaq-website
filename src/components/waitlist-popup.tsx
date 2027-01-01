"use client";

import Link from "next/link";
import { unstable_isUnrecognizedActionError as isOutdatedPage } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type CSSProperties, type FormEvent, type MouseEvent } from "react";
import { bark, prepareBark } from "@/lib/bark";
import { keepFocusInside } from "@/lib/keep-focus-inside";
import { loadTurnstile } from "@/lib/turnstile";
import { joinWaitlist } from "@/lib/waitlist/actions";
import { consentText, roles, trapField, type SignupResult } from "@/lib/waitlist/options";
import { Puppy } from "./puppy";

/** The Zod schema, fetched when the popup opens. */
const loadSchema = () => import("@/lib/waitlist/schema");

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const spamCheckWaitMs = 12_000;
/** Cloudflare's full-width check is never narrower than this, so smaller phones get the compact one. */
const flexibleMinWidth = 300;

const problems = {
  limited: "That’s a lot of tries. Please wait an hour, then try again.",
  not_configured: "Sign-up isn’t switched on yet, so nothing was saved. Please come back soon.",
  spam_check: "We couldn’t check that you’re a person. Turn off any script blocker for this page, then try again.",
  outdated: "We’ve updated the site since you opened this page, so nothing was saved. Reload the page, then join again.",
  server: "Something went wrong on our side, so you’re not on the list yet. Please try again.",
} as const;

/** Where each paw print flies when the puppy says thank you: x, y, turn, colour. */
const confetti = [
  [-170, -130, -40, "text-coral"], [-110, -190, 25, "text-cream"], [-40, -215, -15, "text-amber"], [45, -210, 30, "text-signal"],
  [115, -185, -25, "text-coral"], [172, -125, 45, "text-cream"], [-190, -40, 20, "text-signal"], [190, -35, -30, "text-amber"],
  [-165, 55, -60, "text-amber"], [165, 60, 60, "text-coral"],
] as const;

export interface WaitlistPopupProps {
  /** Goes up by one each time the popup should open. */
  opened: number;
  onJoined: () => void;
}

export function WaitlistPopup({ opened, onJoined }: WaitlistPopupProps) {
  const [result, setResult] = useState<SignupResult | null>(null);
  const [sentTo, setSentTo] = useState("");
  const [barks, setBarks] = useState(0);
  const [sending, startSending] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const spamToken = useRef<string | null>(null);
  const refocus = useRef(false);
  const joined = result?.status === "success";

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
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    scroller.current?.scrollTo(0, 0);
    // On a phone, focusing the field would cover the popup with the keyboard at once.
    if (window.matchMedia("(pointer: fine)").matches) email.current?.focus({ preventScroll: true });
    prepareBark();
    void prepareSpamCheck();
    loadSchema().catch(() => undefined);
  }, [opened, prepareSpamCheck]);

  useEffect(
    () => () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    },
    [],
  );

  useEffect(() => {
    if (result?.status === "success") {
      scroller.current?.scrollTo(0, 0);
      thanks.current?.focus({ preventScroll: true });
    }
    if (result?.status === "invalid") email.current?.focus();
    if (!result && refocus.current) {
      refocus.current = false;
      email.current?.focus();
      void prepareSpamCheck();
    }
  }, [result, prepareSpamCheck]);

  useEffect(() => {
    // Closed while it was still sending: no barking at someone who has moved on.
    if (joined && dialog.current?.open) return bark();
  }, [joined, barks]);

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
    } catch (error) {
      // A page left open during a new deployment can never submit again: only a reload helps.
      next = { status: "error", reason: isOutdatedPage(error) ? "outdated" : "server" };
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
    if (next.status === "success") {
      setSentTo(String(data.get("email")).trim());
      onJoined();
    }
    setResult(next);
  };

  // Handled here so that React does not clear the form: a typed address survives an error.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    prepareBark();
    const data = new FormData(event.currentTarget);
    startSending(() => submit(data));
  };

  const close = () => dialog.current?.close();
  // The dialog itself is only hit beside its content. Pressing there closes it.
  const closeOutside = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) close();
  };

  const fieldError = result?.status === "invalid" ? result.message : null;
  const formError =
    result?.status === "limited" ? problems.limited : result?.status === "error" ? problems[result.reason] : null;
  const title = "text-[clamp(1.875rem,3.4vw,2.75rem)] leading-[1.02] font-extrabold tracking-[-0.035em]";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="popup-title"
      onKeyDown={keepFocusInside}
      onPointerDown={closeOutside}
      className="popup m-auto mb-0 max-h-[calc(100dvh-1rem)] w-full max-w-none overflow-clip rounded-t-media bg-cream text-navy shadow-soft sm:mb-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[min(61rem,calc(100%-2rem))] sm:rounded-media"
    >
      <div ref={scroller} className="grid max-h-[inherit] overflow-y-auto overscroll-contain md:grid-cols-[5fr_6fr] short:grid-cols-[2fr_3fr]">
        <div
          className={`on-dark relative flex justify-center overflow-clip bg-blue text-cream transition-[height] duration-300 motion-reduce:transition-none md:h-auto md:items-center short:h-auto short:items-start ${
            joined ? "h-[19rem] items-end pb-4" : "h-40 items-start pt-5 md:pt-0 short:pt-0"
          }`}
        >
          <div className={`relative ${joined ? "w-60" : "w-52"} md:w-[min(92%,26rem)] short:sticky short:top-[calc(50dvh-8rem)] short:w-[min(80%,14rem)] md:short:w-[min(80%,14rem)]`}>
            <Puppy key={joined ? `thanks-${barks}` : `sit-${opened}`} pose={joined ? "thanks" : "sit"} className="w-full" />
            {joined && (
              <div key={barks} aria-hidden="true">
                <div className="pointer-events-none absolute top-1/2 left-1/2">
                  {confetti.map(([x, y, turn, colour]) => (
                    <svg
                      key={`${x}${y}`}
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className={`confetti absolute -top-3 -left-3 size-7 opacity-0 ${colour}`}
                      style={{ "--x": `${x}px`, "--y": `${y}px`, "--r": `${turn}deg` } as CSSProperties}
                    >
                      <path d="M12 11c-3.500 0-6 3-6 6 0 2 1.500 3 3 3s2-.7 3-.7 1.500.7 3 .7 3-1 3-3c0-3-2.500-6-6-6z" />
                      <circle cx="5" cy="11" r="2.200" />
                      <circle cx="9.300" cy="6.500" r="2.400" />
                      <circle cx="14.700" cy="6.500" r="2.400" />
                      <circle cx="19" cy="11" r="2.200" />
                    </svg>
                  ))}
                </div>
                <p className="woof absolute -top-3 -left-10 rotate-[-8deg] rounded-[5px] bg-coral px-3 py-2 font-mono text-base leading-none font-bold text-navy outline-[1.5px] -outline-offset-4 outline-navy md:-top-6 md:left-0 md:px-4 md:py-3 md:text-xl short:top-0 short:-left-5 short:px-3 short:py-2 short:text-base">
                  Woof!
                </p>
              </div>
            )}
          </div>
        </div>

        {joined ? (
          <div role="status" className="flex flex-col items-start justify-center px-5 pt-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-9 md:min-h-[33rem] md:p-11 short:min-h-0 short:p-6">
            <h2 id="popup-title" ref={thanks} tabIndex={-1} className={`${title} outline-none`}>
              Thank you! Welcome to the CODAQ family.
            </h2>
            <p className="mt-4">
              Your place in the presale is booked. A <span className="whitespace-nowrap">thank-you</span> email is on its way to{" "}
              <strong className="wrap-anywhere">{sentTo}</strong>.
            </p>
            <p className="mt-3">
              Our newsletter and product offers will come to the same address. Can&rsquo;t see the email? Look in your spam folder.
            </p>
            <div className="mt-6 flex w-full flex-wrap gap-3">
              <button type="button" onClick={close} className="btn grow bg-blue text-cream hover:bg-deep-blue sm:grow-0">
                Back to the site
              </button>
              <button
                type="button"
                onClick={() => {
                  prepareBark();
                  setBarks((n) => n + 1);
                }}
                className="btn grow bg-navy text-cream sm:grow-0"
              >
                Bark again
              </button>
            </div>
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
        ) : (
          <div className="px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-9 md:p-11 short:p-6">
            <h2 id="popup-title" className={`${title} md:pr-10`}>
              Join the CODAQ family.
            </h2>
            <p className="mt-3">Book your place in the presale of the collar. It&rsquo;s free, and you don&rsquo;t have to buy.</p>
            <form action={submit} onSubmit={onSubmit} noValidate aria-label="Join the waitlist" aria-busy={sending} className="mt-5">
              <label htmlFor="email" className="mb-2 block font-bold">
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
              {/* Nobody sees this field. Programs that fill in every field give themselves away. */}
              <div aria-hidden="true" className="absolute -left-[999rem]">
                <input type="text" name={trapField} tabIndex={-1} autoComplete="off" aria-label="Leave this empty" />
              </div>

              <fieldset className="mt-5">
                <legend className="mb-2.5 font-bold">
                  I am a... <span className="font-normal">(optional)</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(roles).map(([value, label]) => (
                    <label key={value} className="relative cursor-pointer">
                      <input type="radio" name="role" value={value} className="peer sr-only" />
                      <span className="flex min-h-11 items-center rounded-button border-2 border-navy/55 px-3 text-base leading-tight font-semibold transition-colors duration-150 peer-checked:border-blue peer-checked:bg-blue peer-checked:text-cream peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-blue hover:border-navy motion-reduce:transition-none">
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
                className="btn mt-5 min-h-14 w-full bg-blue text-[1.1875rem] text-cream hover:bg-deep-blue aria-disabled:cursor-wait aria-disabled:opacity-80"
              >
                {sending ? "Sending..." : "Join the waitlist"}
              </button>
              <p className="sr-only" role="status">
                {sending ? "Sending your details" : ""}
              </p>
              <div role="alert">
                {formError && <p className="mt-4 rounded-button bg-navy px-4 py-3 font-semibold text-cream">{formError}</p>}
                {result?.status === "error" && result.reason === "outdated" && (
                  <button type="button" onClick={() => location.reload()} className="btn mt-3 w-full bg-navy text-cream">
                    Reload the page
                  </button>
                )}
              </div>
              <p className="mt-4 text-base leading-snug">
                {consentText}{" "}
                <Link href="/privacy" prefetch={false} onClick={close} className="link">
                  How we use your details
                </Link>
              </p>
            </form>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-button bg-cream text-navy"
      >
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </button>
    </dialog>
  );
}
