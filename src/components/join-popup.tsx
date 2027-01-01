"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import type { WaitlistPopupProps } from "./waitlist-popup";

/** The popup and its form, fetched when someone reaches for a button instead of with the page. */
const load = () => import("./waitlist-popup");

/**
 * Makes every link marked data-join open the waitlist popup. Without JavaScript, or before it has
 * loaded, those links go to the waitlist section instead.
 */
export function JoinPopup() {
  const [Popup, setPopup] = useState<ComponentType<WaitlistPopupProps> | null>(null);
  const [visit, setVisit] = useState({ opened: 0, form: 0 });
  const joined = useRef(false);

  useEffect(() => {
    const isJoin = (event: Event) => event.target instanceof Element && event.target.closest("[data-join]") !== null;
    const warmUp = (event: Event) => {
      if (isJoin(event)) load().catch(() => undefined);
    };
    const open = async (event: MouseEvent) => {
      if (!isJoin(event) || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      document.querySelectorAll<HTMLDialogElement>("dialog[open]").forEach((dialog) => dialog.close());
      try {
        const { WaitlistPopup } = await load();
        setPopup(() => WaitlistPopup);
        // After a sign-up the next visitor gets a fresh form; otherwise what was typed is still there.
        const fresh = joined.current ? 1 : 0;
        joined.current = false;
        setVisit(({ opened, form }) => ({ opened: opened + 1, form: form + fresh }));
      } catch {
        // Offline: the link can be pressed again.
      }
    };
    // Capture: this runs before the links' own handlers, which then leave the press alone.
    document.addEventListener("click", open, true);
    document.addEventListener("pointerover", warmUp, { passive: true });
    document.addEventListener("focusin", warmUp);
    return () => {
      document.removeEventListener("click", open, true);
      document.removeEventListener("pointerover", warmUp);
      document.removeEventListener("focusin", warmUp);
    };
  }, []);

  return Popup && <Popup key={visit.form} opened={visit.opened} onJoined={() => (joined.current = true)} />;
}
