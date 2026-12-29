"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Wordmark } from "./wordmark";

const links = [
  { href: "/#vision", label: "Vision" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#prototype", label: "Prototype" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function Navbar({ overHero = false }: { overHero?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const bar = scrolled || !overHero;

  useEffect(() => {
    const mark = sentinel.current;
    if (!mark) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry?.isIntersecting));
    observer.observe(mark);
    return () => observer.disconnect();
  }, []);

  // Lay out the sections further down once the visitor starts using the page.
  useEffect(() => {
    const events = ["scroll", "pointerdown", "keydown"] as const;
    const wake = () => {
      document.documentElement.dataset.awake = "";
      events.forEach((name) => window.removeEventListener(name, wake));
    };
    events.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    return () => events.forEach((name) => window.removeEventListener(name, wake));
  }, []);

  // The menu only exists on small screens; close it if the window grows.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)");
    const close = () => wide.matches && menu.current?.close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  const openMenu = () => {
    menu.current?.showModal();
    setOpen(true);
  };

  // A modal dialog makes the page inert; this also keeps Tab from leaving for the browser bar.
  const keepFocusInside = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Tab") return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("a, button")];
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="absolute top-0 h-20 w-px" />
      <header
        data-bar={bar}
        className={`site-header fixed inset-x-0 top-0 z-40 border-b pt-[env(safe-area-inset-top)] transition-colors duration-200 ${
          bar ? "border-navy/15 bg-cream text-navy" : "on-dark border-transparent text-cream"
        }`}
      >
        <nav
          aria-label="Main"
          className={`shell flex items-center justify-between gap-4 ${bar ? "h-16" : "h-16 md:h-20"}`}
        >
          <Link href="/" prefetch={false} aria-label="CODAQ, home" className="flex min-h-11 items-center md:flex-1">
            <Wordmark className="h-6 w-auto translate-y-[8%] md:h-7" />
          </Link>
          <ul className="hidden items-center gap-1 md:flex">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  prefetch={false}
                  className="flex min-h-11 items-center rounded-button px-2.5 font-semibold underline-offset-4 hover:underline lg:px-4"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 md:flex-1 md:justify-end">
            <Link
              href="/#waitlist"
              prefetch={false}
              className={`btn min-h-11 px-4 py-2 text-base ${bar ? "bg-blue text-cream hover:bg-deep-blue" : "bg-deep-blue text-cream"}`}
            >
              <span>Join</span>
              <span className="hidden whitespace-pre md:inline"> the waitlist</span>
            </Link>
            <button
              type="button"
              onClick={openMenu}
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={open}
              className="js-only -mr-2 grid size-11 cursor-pointer place-items-center rounded-button md:hidden"
            >
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
                <path d="M3 8h18M3 16h18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </nav>
      </header>

      <dialog
        ref={menu}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        onKeyDown={keepFocusInside}
        className="on-dark m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-blue text-cream"
      >
        <div className="flex min-h-full flex-col pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="shell flex h-16 shrink-0 items-center justify-between">
            <Wordmark className="h-6 w-auto translate-y-[8%]" />
            <button
              type="button"
              onClick={() => menu.current?.close()}
              aria-label="Close menu"
              className="-mr-2 grid size-11 cursor-pointer place-items-center rounded-button"
            >
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <ul className="shell my-auto py-4">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  prefetch={false}
                  onClick={() => menu.current?.close()}
                  className="flex min-h-14 items-center py-1.5 text-[clamp(2.25rem,11vw,3.5rem)] leading-none font-extrabold tracking-[-0.035em]"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="shell">
            <Link
              href="/#waitlist"
              prefetch={false}
              onClick={() => menu.current?.close()}
              className="btn w-full bg-cream text-navy"
            >
              Join the waitlist
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
