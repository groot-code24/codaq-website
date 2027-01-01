import { recordingLine } from "@/lib/wave";
import { HeroWave } from "../hero-wave";
import { WaveEdge } from "../wave-edge";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="on-dark relative flex min-h-svh flex-col overflow-clip bg-blue text-cream"
    >
      <div className="shell relative z-10 flex flex-1 flex-col items-center justify-center pt-20 pb-6 text-center md:pt-24 short:pt-17 short:pb-2">
        <div className="relative">
          <h1 id="hero-title" className="rise mx-auto max-w-[13ch] text-hero sm:max-w-[15ch]">
            They&rsquo;ve always had something to say.
          </h1>
          <p className="stamp-in mx-auto mt-5 w-fit rotate-[-5deg] rounded-[5px] bg-coral px-3.5 py-2.5 font-mono text-[clamp(0.6875rem,3.4vw,0.8125rem)] leading-tight font-bold whitespace-nowrap text-navy outline-[1.5px] -outline-offset-[5px] outline-navy short:mt-2 xl:absolute xl:-right-36 xl:-bottom-20 xl:mt-0 xl:rotate-[8deg] xl:px-5 xl:py-4 xl:text-left xl:text-[0.9375rem]">
            <span className="xl:block">Early research · </span>
            <span className="xl:block">Starting with dogs</span>
          </p>
        </div>
        <p className="mt-5 max-w-[34rem] text-body md:mt-8 short:mt-3">
          CODAQ is building AI that looks and listens, so animals can be better understood. We&rsquo;re
          starting with dogs.
        </p>
        <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row md:mt-8 short:mt-4">
          <a href="#waitlist" data-join aria-haspopup="dialog" className="btn bg-cream text-navy">
            Join the waitlist
          </a>
          <a href="#film" className="btn bg-deep-blue text-cream">
            Watch the film
          </a>
        </div>
      </div>
      <div className="h-[clamp(3rem,13svh,8.5rem)] shrink-0">
        <HeroWave d={recordingLine(2880, 1200)} />
      </div>
      <WaveEdge className="-mb-px shrink-0 text-cream" />
    </section>
  );
}
