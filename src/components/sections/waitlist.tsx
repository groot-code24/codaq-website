import { site } from "@/config/site";
import { WaitlistForm } from "../waitlist-form";
import { WaveEdge } from "../wave-edge";

export function Waitlist() {
  return (
    <section id="waitlist" aria-labelledby="waitlist-title" className="on-dark scroll-mt-0 bg-blue text-cream">
      <WaveEdge className="-mt-px rotate-180 text-cream" phase={3.6} />
      <div className="shell pt-10 pb-20 text-center md:pt-20 md:pb-36">
        <h2 id="waitlist-title" className="mx-auto max-w-[13ch] text-hero">
          Help us learn to listen.
        </h2>
        <p className="mx-auto mt-5 mb-10 max-w-[30rem] text-balance text-body md:mt-7 md:mb-12">
          Be among the first to hear when there&rsquo;s something to try.
        </p>
        <WaitlistForm contactEmail={site.contactEmail} />
      </div>
    </section>
  );
}
