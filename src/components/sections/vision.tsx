import Image, { type StaticImageData } from "next/image";
import cat from "@/assets/cat-inline.jpg";
import cow from "@/assets/cow-inline.jpg";
import snow from "@/assets/man.jpg";
import { WaveEdge } from "../wave-edge";

/** A tiny picture that sits inside a line of large text. */
function InlinePicture({ src }: { src: StaticImageData }) {
  return (
    <Image
      src={src}
      alt=""
      sizes="160px"
      quality={60}
      className="mr-[0.2em] inline-block h-[0.95em] w-[1.425em] rounded-[0.24em] object-cover align-[-0.16em]"
    />
  );
}

export function Vision() {
  return (
    <section id="vision" aria-labelledby="vision-title" className="bg-cream">
      <div className="relative overflow-clip bg-[#d5dde2]">
        <Image
          src={snow}
          alt="Seen from far away, a person and a dog walk together across a wide field of snow."
          sizes="100vw"
          quality={60}
          className="h-[max(38rem,100svh)] w-full object-cover object-[27%_100%] md:h-[max(44rem,112svh)] md:object-[30%_100%]"
        />
        <div className="absolute inset-x-0 top-0">
          <WaveEdge className="-mt-px rotate-180 text-cream" phase={2.4} />
          <div className="shell pt-[clamp(1.5rem,7svh,5rem)] text-center">
            <h2
              id="vision-title"
              className="reveal mx-auto max-w-[19ch] text-[clamp(2.25rem,5.6vw,5.25rem)] leading-[1] font-extrabold tracking-[-0.035em]"
            >
              What if we could understand the animals we share this world with?
            </h2>
          </div>
        </div>
        <WaveEdge className="absolute inset-x-0 -bottom-px text-cream" phase={0.6} />
      </div>

      <div className="shell pt-16 pb-24 md:pt-28 md:pb-44">
        <div className="mx-auto max-w-[62rem] space-y-[0.9em] text-[clamp(1.6rem,3.5vw,3.1rem)] leading-[1.2] font-semibold tracking-[-0.02em]">
          <p className="reveal text-title text-blue">A world where animals are better understood.</p>
          <p className="reveal">
            Every day, animals try to tell us something. We look, we listen, and then we guess.
          </p>
          <p className="reveal">
            CODAQ is building AI that looks and listens together: the sound, the body, the place, and what
            happened just before.
          </p>
          <p className="reveal">
            We begin with dogs. One day, we hope to learn from{" "}
            <span className="whitespace-nowrap">
              <InlinePicture src={cat} />
              cats,
            </span>{" "}
            <span className="whitespace-nowrap">
              <InlinePicture src={cow} />
              cows
            </span>{" "}
            and many others.
          </p>
        </div>
      </div>
    </section>
  );
}
