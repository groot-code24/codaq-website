const questions = [
  {
    q: "Is this a dog translator?",
    a: "No. It looks for clues and suggests a likely meaning, with its evidence.",
  },
  {
    q: "Can I use it today?",
    a: "Not yet. It is a research prototype. Join the waitlist and we’ll write when there is something to try.",
  },
  {
    q: "What do I get when I join the waitlist?",
    a: "A place in the presale of the collar, our newsletter and product offers, all by email. You pay nothing now, and you don’t have to buy. We have not announced a date or a price.",
  },
  {
    q: "Why does it say “not sure”?",
    a: "Because a wrong guess can mislead you. We would rather say so.",
  },
  {
    q: "Can it tell me if my dog is ill or safe to approach?",
    a: "No. If you are worried about your dog’s health, see a vet.",
  },
  { q: "Will it work for cats?", a: "We hope so, one day. We begin with dogs." },
] as const;

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-cream pb-20 md:pb-36">
      <div className="shell grid gap-8 md:grid-cols-12">
        <h2 id="faq-title" className="reveal text-title md:col-span-4">
          Fair questions
        </h2>
        <div className="md:col-span-8">
          {questions.map(({ q, a }) => (
            <details key={q} className="border-t-2 border-navy/15 last:border-b-2">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-[clamp(1.1875rem,1.9vw,1.625rem)] leading-snug font-bold tracking-[-0.015em]">
                {q}
                <svg viewBox="0 0 24 24" aria-hidden="true" className="faq-mark size-6 shrink-0 text-blue transition-transform duration-150 motion-reduce:transition-none">
                  <path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" />
                </svg>
              </summary>
              <p className="max-w-[60ch] pr-10 pb-6">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
