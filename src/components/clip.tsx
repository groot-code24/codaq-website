"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

interface ClipProps {
  src: string;
  poster: StaticImageData;
  /** What the clip shows. */
  label: string;
  sizes: string;
  className?: string;
  mediaClassName?: string;
  /** Path to a captions file. Also turns on the sound button. */
  captions?: string;
  /** Drawn under the picture, with a line that follows the playing position. */
  track?: ReactNode;
}

const control =
  "grid size-11 cursor-pointer place-items-center rounded-button bg-night/85 text-cream transition-transform duration-150 active:scale-95";

export function Clip({ src, poster, label, sizes, className = "", mediaClassName = "", captions, track }: ClipProps) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const playhead = useRef<HTMLDivElement>(null);
  const stoppedByVisitor = useRef(false);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(true);

  // Fetch the file only when the clip is close to the screen.
  useEffect(() => {
    if (!root.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "300px" },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  // Play while visible, unless the visitor paused it or asked for less motion.
  useEffect(() => {
    const element = video.current;
    if (!near || !element) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) element.pause();
        else if (!still.matches && !stoppedByVisitor.current) element.play().catch(() => undefined);
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [near]);

  // Move the line along the sound wave. Transform only.
  useEffect(() => {
    if (!playing || !playhead.current) return;
    let frame = 0;
    const tick = () => {
      const element = video.current;
      if (element?.duration && playhead.current) {
        playhead.current.style.transform = `translateX(${(element.currentTime / element.duration) * 100}%)`;
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const togglePlay = () => {
    const element = video.current;
    if (!element) return;
    stoppedByVisitor.current = !element.paused;
    if (element.paused) element.play().catch(() => undefined);
    else element.pause();
  };

  return (
    <div ref={root} className={className}>
      <div className={`relative overflow-clip rounded-media bg-night ${mediaClassName}`}>
        <Image src={poster} alt={label} sizes={sizes} quality={60} className="size-full object-cover" />
        {near && (
          <video
            ref={video}
            src={src}
            aria-label={label}
            muted={muted}
            loop
            playsInline
            preload="metadata"
            onPlay={() => {
              setPlaying(true);
              setStarted(true);
            }}
            onPause={() => setPlaying(false)}
            className={`absolute inset-0 size-full object-cover ${started ? "" : "opacity-0"}`}
          >
            {captions && <track kind="captions" src={captions} srcLang="en" label="English" default />}
          </video>
        )}
        <noscript>
          <video src={src} controls preload="none" className="absolute inset-0 size-full object-cover" />
        </noscript>
        <div className="js-only absolute right-3 bottom-3 flex gap-2">
          {captions && (
            <button type="button" className={control} onClick={() => setMuted(!muted)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" strokeLinejoin="round" />
                <path d={muted ? "M16 9.5l5 5M21 9.5l-5 5" : "M15.5 9a4.5 4.5 0 010 6M18.5 6.5a8 8 0 010 11"} />
              </svg>
            </button>
          )}
          <button type="button" className={control} onClick={togglePlay} aria-label={playing ? "Pause video" : "Play video"}>
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true" fill="currentColor">
              <path d={playing ? "M6.5 5h4v14h-4zM13.5 5h4v14h-4z" : "M8 4.5v15l12-7.5z"} />
            </svg>
          </button>
        </div>
      </div>
      {track && (
        <div className="relative mt-4 overflow-clip">
          {track}
          <div ref={playhead} aria-hidden="true" className="absolute inset-0">
            <div className="h-full w-0.5 bg-cream" />
          </div>
        </div>
      )}
    </div>
  );
}
