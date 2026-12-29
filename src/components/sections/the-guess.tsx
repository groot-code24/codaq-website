import Image from "next/image";
import earnest from "@/assets/earnest.jpg";
import leash from "@/assets/leash.jpg";
import look from "@/assets/window.jpg";

const line = "reveal text-[clamp(2.5rem,7.4vw,7rem)] leading-[0.98] font-extrabold tracking-[-0.035em]";
const frame = "reveal overflow-clip rounded-media bg-navy/10";

export function TheGuess() {
  return (
    <section aria-label="We look, we listen, and then we guess" className="bg-cream pt-14 pb-20 md:pt-20 md:pb-36">
      <div className="shell grid gap-y-20 md:grid-cols-12 md:gap-x-8 md:gap-y-32">
        <div className="grid gap-5 md:col-span-12 md:grid-cols-12 md:items-end md:gap-8">
          <div className={`${frame} md:col-span-7`}>
            <Image
              src={look}
              alt="A black and white dog looks steadily out of a window."
              sizes="(min-width: 1408px) 750px, (min-width: 768px) 56vw, 92vw"
              quality={60}
              className="aspect-[4/5] w-full object-cover object-[45%_50%] sm:aspect-[3/2]"
            />
          </div>
          <p className={`${line} md:col-span-5 md:pb-6`}>We look.</p>
        </div>

        <div className="grid gap-5 md:col-span-12 md:grid-cols-12 md:items-start md:gap-8">
          <p className={`${line} order-2 md:order-1 md:col-span-5 md:pt-6 md:text-right`}>We listen.</p>
          <div className={`${frame} order-1 md:order-2 md:col-span-7`}>
            <Image
              src={leash}
              alt="A small white dog, tied to a tree on a city street, turns towards something out of view."
              sizes="(min-width: 1408px) 750px, (min-width: 768px) 56vw, 92vw"
              quality={60}
              className="aspect-square w-full object-cover object-[72%_60%] sm:aspect-[5/4]"
            />
          </div>
        </div>

        <div className="grid gap-5 md:col-span-12 md:gap-10">
          <div className={frame}>
            <Image
              src={earnest}
              alt="A brown and white dog lying in long grass looks straight at you, one ear folded."
              sizes="(min-width: 1408px) 1300px, 92vw"
              quality={60}
              className="aspect-[4/5] w-full object-cover object-[42%_40%] sm:aspect-[16/9]"
            />
          </div>
          <p className={`${line} md:text-center`}>And then, we guess.</p>
        </div>
      </div>
    </section>
  );
}
