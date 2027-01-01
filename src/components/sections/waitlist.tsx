import Image from "next/image";
import collar from "@/assets/collar.jpg";
import { site } from "@/config/site";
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
      <div className="shell pt-10 pb-20 md:pt-16 md:pb-32">
        <div className="grid items-center gap-x-14 gap-y-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <h2 id="waitlist-title" className="max-w-[12ch] text-hero">
              Book your place in the presale.
            </h2>
            <p className="mt-5 max-w-[34rem] text-body md:mt-7">
              The CODAQ collar is in development. Join the waitlist now to be there when it goes on sale. You pay nothing
              today, and you don&rsquo;t have to buy.
            </p>
            <a
              href="#waitlist"
              data-join
              aria-haspopup="dialog"
              className="js-only btn mt-7 min-h-16 w-full bg-cream px-8 text-[1.25rem] text-navy sm:w-auto md:mt-9"
            >
              Join the waitlist
            </a>
            <noscript>
              <p className="mt-7 font-semibold">
                Joining needs JavaScript. You can also write to{" "}
                <a className="link wrap-anywhere" href={`mailto:${site.contactEmail}`}>
                  {site.contactEmail}
                </a>
                .
              </p>
            </noscript>
          </div>
          <Image
            src={collar}
            alt="A computer picture of the planned collar: a dark woven band with a smooth metal case marked CODAQ."
            sizes="(min-width: 1408px) 520px, (min-width: 768px) 40vw, 92vw"
            quality={75}
            className="aspect-[4/3] w-full rounded-media object-cover md:col-span-5 md:aspect-square"
          />
        </div>
        <ul className="mt-12 grid gap-x-8 md:mt-20 md:grid-cols-3">
          {benefits.map(({ name, text }) => (
            <li key={name} className="border-t-2 border-cream/25 py-5">
              <strong className="block text-[1.1875rem] leading-snug font-bold">{name}</strong>
              <span className="mt-0.5 block">{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
