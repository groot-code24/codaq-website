"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import type { LinkResult } from "@/lib/waitlist/service";

interface Message {
  title: string;
  text: string;
}

interface PressOnceProps {
  action: (state: LinkResult, form: FormData) => Promise<LinkResult>;
  token: string;
  button: string;
  busy: string;
  messages: Record<"idle" | "done" | "bad_link", Message>;
}

/** A page with one button. Nothing happens on opening it: mail scanners open links too. */
export function PressOnce({ action, token, button, busy, messages }: PressOnceProps) {
  const [state, press, pending] = useActionState(action, token ? "idle" : "bad_link");
  const heading = useRef<HTMLHeadingElement>(null);
  const before = useRef(state);
  const { title, text } = messages[state === "error" ? "idle" : state];

  useEffect(() => {
    if (before.current !== state) heading.current?.focus();
    before.current = state;
  }, [state]);

  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="max-w-[14ch] text-title outline-none">
        {title}
      </h1>
      <p className="mt-5 max-w-[34rem]">{text}</p>
      {state === "idle" || state === "error" ? (
        <form action={press} className="mt-8">
          <input type="hidden" name="token" value={token} />
          <div role="alert">
            {state === "error" && (
              <p className="mb-5 max-w-[34rem] font-semibold">
                Something went wrong on our side and nothing was changed. Please try again.
              </p>
            )}
          </div>
          <button type="submit" aria-disabled={pending} className="btn bg-blue text-cream hover:bg-deep-blue">
            {pending ? busy : button}
          </button>
        </form>
      ) : (
        <Link href={state === "bad_link" ? "/#waitlist" : "/"} className="btn mt-8 bg-blue text-cream hover:bg-deep-blue">
          {state === "bad_link" ? "Go to the waitlist" : "Back to CODAQ"}
        </Link>
      )}
    </>
  );
}
