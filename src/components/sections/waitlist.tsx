import Image from "next/image";
import collar from "@/assets/collar.webp";
import collarCase from "@/assets/collar-case.webp";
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
        <div className="grid items-center gap-x-8 gap-y-10 short:grid-cols-2 lg:grid-cols-2 lg:gap-x-14">
          <div>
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
          {/* Everything inside is placed in percent of the panel, so the product is always shown whole. */}
          <div
            data-product
            className="rounded-media bg-cream p-[5%] short:w-[min(100%,calc((100svh-5rem)*1.09))] short:justify-self-end"
          >
            <div className="relative aspect-[1152/1051]">
              <Image
                src={collar}
                alt="The design of the CODAQ collar: a dark woven band with a smooth metal case marked CODAQ and a thin orange line along its edge."
                sizes="(min-width: 1408px) 420px, (min-width: 1024px) 30vw, (max-height: 480px) and (min-width: 640px) 30vw, 60vw"
                className="absolute top-0 left-0 w-[69.4%] drop-shadow-product"
              />
              <Image
                src={collarCase}
                alt="The same metal case on its own, seen from above."
                sizes="(min-width: 1408px) 270px, (min-width: 1024px) 19vw, (max-height: 480px) and (min-width: 640px) 19vw, 38vw"
                className="absolute right-0 bottom-0 w-[43.6%] drop-shadow-product"
              />
            </div>
          </div>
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
