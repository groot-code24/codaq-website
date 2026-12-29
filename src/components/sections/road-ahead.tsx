import cat from "@/assets/cat-poster.jpg";
import cows from "@/assets/cows-poster.jpg";
import { Clip } from "../clip";

const stages = [
  { when: "Today", what: "A research prototype that looks and listens, and often says “not sure”." },
  { when: "Testing now", what: "Learning from sound and picture together." },
  { when: "Next", what: "Ears, tail and body signals." },
  { when: "Then", what: "Review by behaviour professionals, and tests on dogs it has never met." },
] as const;

const when = "text-[clamp(1.5rem,2.6vw,2.25rem)] leading-tight font-extrabold tracking-[-0.025em] md:col-span-4";
const what = "max-w-[38ch] text-[clamp(1.125rem,1.7vw,1.5rem)] leading-snug md:col-span-8";
const row = "grid gap-x-8 gap-y-1.5 border-t-2 border-navy/15 py-6 md:grid-cols-12 md:py-9";

export function RoadAhead() {
  return (
    <section aria-labelledby="road-title" className="bg-cream py-20 md:py-36">
      <div className="shell">
        <h2 id="road-title" className="reveal text-title">
          The road ahead
        </h2>
        <ol className="mt-10 md:mt-16">
          {stages.map((stage, i) => (
            <li key={stage.when} className={`${row} ${i === 0 ? "border-blue" : ""}`}>
              <h3 className={`${when} ${i === 0 ? "text-blue" : ""}`}>{stage.when}</h3>
              <p className={what}>{stage.what}</p>
            </li>
          ))}
          <li className={row}>
            <h3 className={when}>One day</h3>
            <div className="md:col-span-8">
              <p className={what}>Cats, cows and many others.</p>
              <p className="mt-3 font-mono text-[0.8125rem] font-bold">Long-term ambition, not built yet</p>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-12 md:col-span-12 md:mt-8 md:gap-6">
              <Clip
                src="/clips/cat.mp4"
                poster={cat}
                label="A tabby cat lies on its side and looks up while a hand strokes its cheek."
                sizes="(min-width: 640px) 40vw, 92vw"
                className="sm:col-span-5"
                mediaClassName="aspect-[4/3] sm:aspect-auto sm:h-[clamp(16rem,32vw,28rem)]"
              />
              <Clip
                src="/clips/cows.mp4"
                poster={cows}
                label="A line of cows walks across a wide green hill under a blue sky."
                sizes="(min-width: 640px) 55vw, 92vw"
                className="sm:col-span-7"
                mediaClassName="aspect-[4/3] sm:aspect-auto sm:h-[clamp(16rem,32vw,28rem)]"
              />
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
