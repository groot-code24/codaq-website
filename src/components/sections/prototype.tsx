import type { CSSProperties, ReactNode } from "react";
import poster from "@/assets/shiba-poster.jpg";
import { demo } from "@/data/demo";
import { loudness } from "@/lib/wave";
import { Clip } from "../clip";
import { Steps } from "../steps";

function Step({ index, children }: { index: number; children: ReactNode }) {
  return (
    <li className="step border-t border-cream/20 py-5 md:py-6" style={{ "--i": index } as CSSProperties}>
      {children}
    </li>
  );
}

/** One mark for each frame the prototype looked at. */
function Frames({ filled }: { filled: (frame: (typeof demo.frames)[number]) => boolean }) {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {demo.frames.map((frame, i) => (
        <span
          key={i}
          className={`h-5 flex-1 rounded-[3px] border-[1.5px] border-signal ${filled(frame) ? "bg-signal" : "opacity-45"}`}
        />
      ))}
    </span>
  );
}

/** Neighbouring frames with the same behaviour share one labelled mark. */
function Behaviours() {
  const runs: { behaviour: string | null; frames: number }[] = [];
  for (const { behaviour } of demo.frames) {
    const last = runs.at(-1);
    if (last && last.behaviour === behaviour) last.frames += 1;
    else runs.push({ behaviour, frames: 1 });
  }
  return (
    <span aria-hidden="true" className="grid grid-cols-12 gap-1 font-mono text-[0.75rem] leading-none font-bold">
      {runs.map(({ behaviour, frames }, i) => (
        <span
          key={i}
          style={{ gridColumn: `span ${frames}` }}
          className={`grid h-6 place-items-center rounded-[3px] border-[1.5px] ${
            behaviour === "sit"
              ? "border-signal bg-signal text-night"
              : behaviour
                ? "border-signal text-signal"
                : "border-signal opacity-45"
          }`}
        >
          {behaviour}
        </span>
      ))}
    </span>
  );
}

function SoundWave() {
  const d = loudness(120)
    .map((v, i) => {
      const h = Math.max(2, Math.round(v * 58));
      return `M${i * 4} ${(60 - h) / 2}h2.4v${h}h-2.4z`;
    })
    .join("");
  return (
    <svg viewBox="0 0 480 60" preserveAspectRatio="none" aria-hidden="true" className="block h-14 w-full text-signal">
      <path d={d} fill="currentColor" />
    </svg>
  );
}

const finding = "mb-3 block text-[1.1875rem] font-semibold md:text-[1.375rem]";

export function Prototype() {
  return (
    <section id="prototype" aria-labelledby="prototype-title" className="on-dark bg-night py-20 text-cream md:py-32">
      <div className="shell">
        <h2 id="prototype-title" className="reveal text-title">
          The real prototype.
          <br />
          Its real answer.
        </h2>

        <div className="mt-10 grid gap-10 md:mt-16 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
          <Clip
            src="/clips/shiba.mp4"
            poster={poster}
            label="A Shiba dog comes through a doorway, walks up to the camera and looks into it."
            sizes="(min-width: 1408px) 720px, (min-width: 1024px) 55vw, 92vw"
            captions="/clips/shiba.vtt"
            mediaClassName="aspect-video"
            track={<SoundWave />}
          />
            <p className="mt-6 max-w-[62ch] font-mono text-[0.8125rem] leading-relaxed text-cream/85">
              Recorded output from a research prototype. Scores are not measured chances. Rules not yet reviewed by a
              behaviour professional.
            </p>
          </div>

          <Steps className="lg:col-span-5">
            <ol className="border-b border-cream/20">
              <Step index={0}>
                <span className={finding}>
                  Dog found in {demo.framesWithDog} of {demo.framesLookedAt} frames
                </span>
                <Frames filled={(f) => f.dogFound} />
              </Step>
              <Step index={1}>
                <span className={finding}>Dog sound heard: bark {demo.bark.toFixed(2)}</span>
                <span aria-hidden="true" className="block h-2 overflow-clip rounded-full bg-cream/15">
                  <span className="block h-full rounded-full bg-signal" style={{ width: `${demo.bark * 100}%` }} />
                </span>
              </Step>
              <Step index={2}>
                <span className={finding}>
                  Behaviour seen: sit in {demo.sitFrames} frames, stand in {demo.standFrames}
                </span>
                <Behaviours />
              </Step>
              <Step index={3}>
                <span className="block text-cream/80">Likely meaning:</span>
                <strong className="mt-1 block text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.05] font-extrabold tracking-[-0.03em] text-amber">
                  {demo.answer}
                </strong>
              </Step>
            </ol>
          </Steps>
        </div>

        <p className="reveal mt-16 max-w-[24ch] text-[clamp(1.75rem,4.2vw,3.6rem)] leading-[1.1] font-bold tracking-[-0.025em] md:mt-28">
          The person filming was. They called it: &ldquo;Shiba dog that wants to walk&rdquo;. That gap is the work
          ahead.
        </p>
      </div>
    </section>
  );
}
