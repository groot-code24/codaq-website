import Image from "next/image";
import collar from "@/assets/collar.jpg";
import { site } from "@/config/site";
import { WaitlistForm } from "../waitlist-form";
import { WaveEdge } from "../wave-edge";

const benefits = [
  { name: "A place in the presale", text: "When it opens, we write to you first." },
  { name: "The newsletter", text: "What we are building, and what we learn on the way." },
  { name: "Product offers", text: "Offers on the collar, by email, when we have them." },
] as const;

export function Waitlist() {
  return (
    <section id="waitlist" aria-labelledby="waitlist-title" className="on-dark scroll-mt-0 bg-blue text-cream">
      <WaveEdge className="-mt-px rotate-180 text-cream" phase={3.6} />
      <div className="shell grid gap-y-10 pt-10 pb-20 md:pt-16 md:pb-32 lg:grid-cols-12 lg:gap-x-14">
        <div className="lg:col-span-6 lg:row-start-1">
          <h2 id="waitlist-title" className="max-w-[12ch] text-hero lg:text-[clamp(3.5rem,5.4vw,5.5rem)]">
            Book your place in the presale.
          </h2>
          <p className="mt-5 max-w-[34rem] text-body md:mt-7">
            The CODAQ collar is in development. Join the waitlist now to be there when it goes on sale. You pay nothing
            today, and you don&rsquo;t have to buy.
          </p>
        </div>

        <div className="lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1 lg:self-center">
          <WaitlistForm contactEmail={site.contactEmail} />
        </div>

        <div className="grid gap-8 sm:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] sm:items-center lg:col-span-6 lg:row-start-2 lg:self-start">
          <ul className="divide-y-2 divide-cream/25 border-y-2 border-cream/25">
            {benefits.map(({ name, text }) => (
              <li key={name} className="py-4">
                <strong className="block text-[1.1875rem] leading-snug font-bold">{name}</strong>
                <span className="mt-0.5 block">{text}</span>
              </li>
            ))}
          </ul>
          <Image
            src={collar}
            alt="A computer picture of the planned collar: a dark woven band with a smooth metal case marked CODAQ."
            sizes="(min-width: 640px) 240px, 92vw"
            quality={75}
            className="aspect-square w-full rounded-media object-cover"
          />
        </div>
      </div>
    </section>
  );
}
