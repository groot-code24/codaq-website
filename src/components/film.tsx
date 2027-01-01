"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";

interface FilmProps {
  /** Paths without the ending: each has a wide and a tall version. */
  wide: { src: string; poster: StaticImageData };
  tall: { src: string; poster: StaticImageData };
  captions: string;
  label: string;
}

/** A film with sound. Nothing is fetched until play is pressed. Phones held upright get the tall version. */
export function Film({ wide, tall, captions, label }: FilmProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);

  const play = () => {
    setOpen(true);
    video.current?.focus();
    // Refused or failed: the browser's own controls are there to try again.
    video.current?.play().catch(() => undefined);
  };

  const sources = (
    <>
      <source media="(min-width: 48rem) or (orientation: landscape)" src={wide.src} type="video/mp4" />
      <source src={tall.src} type="video/mp4" />
      {/* The words are also drawn in the picture, so this track is not switched on by itself. */}
      <track kind="captions" src={captions} srcLang="en" label="English" />
    </>
  );

  return (
    <div className="on-dark relative mx-auto aspect-[9/16] max-w-[26rem] overflow-clip rounded-media bg-night text-cream wide:aspect-video wide:max-w-[min(100%,calc(88svh*16/9))]">
      <video
        ref={video}
        controls={open}
        playsInline
        preload="none"
        aria-label={label}
        tabIndex={open ? 0 : -1}
        onEnded={() => setOpen(false)}
        className="absolute inset-0 size-full object-contain"
      >
        {sources}
      </video>
      <noscript>
        <video controls playsInline preload="none" aria-label={label} className="absolute inset-0 size-full object-contain">
          {sources}
        </video>
      </noscript>
      {!open && (
        <button type="button" onClick={play} className="js-only group absolute inset-0 size-full cursor-pointer -outline-offset-8">
          <Image src={tall.poster} alt="" sizes="(min-width: 480px) 416px, 92vw" quality={60} className="size-full object-cover wide:hidden" />
          <Image
            src={wide.poster}
            alt=""
            sizes="(min-width: 1408px) 1300px, 92vw"
            quality={60}
            className="hidden size-full object-cover wide:block"
          />
          <span className="absolute bottom-5 left-5 flex min-h-16 items-center gap-3 rounded-button bg-cream pr-5 pl-4 text-[1.0625rem] font-bold text-navy shadow-soft transition-transform duration-150 group-hover:-translate-y-0.5 group-active:scale-[0.98] motion-reduce:transition-none wide:bottom-8 wide:left-8">
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true" fill="currentColor">
              <path d="M8 4.5v15l12-7.5z" />
            </svg>
            <span className="text-left leading-tight whitespace-nowrap">
              Play the film <span className="block text-sm font-medium">1 minute, with sound</span>
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
