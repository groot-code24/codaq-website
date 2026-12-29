import { threePartLine } from "@/lib/wave";

const steps = [
  { name: "Picture", text: "Where is the dog, and what is it doing?" },
  { name: "Sound", text: "Is a dog heard, and what kind of call is it?" },
  {
    name: "Likely meaning",
    text: "Written rules weigh both and give an answer with its evidence, or “not sure”.",
  },
] as const;

export function HowItWorks() {
  const line = threePartLine(2400, 1000);
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="bg-cream pb-24 md:pb-40">
      <div className="shell">
        <h2 id="how-title" className="reveal text-title">
          <span className="inline-block">It looks.</span> <span className="inline-block">It listens.</span>{" "}
          <span className="inline-block md:block">It shows its evidence.</span>
        </h2>
        <div className="relative mt-10 md:mt-16">
          {/* Small screens: the same line, turned to run down the side. */}
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-14 text-blue md:hidden">
            <svg viewBox="0 0 1000 2400" preserveAspectRatio="none" className="h-full w-full">
              <path
                d={line}
                transform="matrix(0 1 1 0 0 0)"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          <div aria-hidden="true" className="relative hidden overflow-clip text-blue md:block">
            <svg viewBox="0 0 2400 1000" preserveAspectRatio="none" className="block h-40 w-full lg:h-52">
              <path d={line} fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="uncover absolute inset-0 origin-right scale-x-0 bg-cream" />
          </div>
          <ol className="grid gap-14 py-4 pl-20 md:mt-8 md:grid-cols-3 md:gap-8 md:p-0">
            {steps.map(({ name, text }) => (
              <li key={name}>
                <h3 className="text-[clamp(1.6rem,2.6vw,2.25rem)] leading-tight font-extrabold tracking-[-0.025em]">
                  {name}
                </h3>
                <p className="mt-2 max-w-[24rem]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
