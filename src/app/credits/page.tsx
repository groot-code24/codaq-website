import type { Metadata } from "next";
import { PlainPage } from "@/components/plain-page";
import { clipCredits, photoCredits, type Credit } from "@/data/credits";

export const metadata: Metadata = {
  title: "Credits",
  description: "The people whose photographs and clips appear on the CODAQ website, with sources and licences.",
  alternates: { canonical: "/credits" },
};

function List({ title, credits }: { title: string; credits: readonly Credit[] }) {
  return (
    <section className="mt-14 md:mt-20">
      <h2 className="text-[clamp(1.5rem,2.6vw,2.25rem)] font-extrabold tracking-[-0.025em]">{title}</h2>
      <ul className="mt-6">
        {credits.map((credit) => (
          <li key={credit.source} className="grid gap-x-8 gap-y-1 border-t-2 border-navy/15 py-6 md:grid-cols-12">
            <div className="min-w-0 md:col-span-5">
              <a href={credit.source} className="link font-bold wrap-anywhere">
                {credit.title}
              </a>
              <p>
                By {credit.author}.{" "}
                <a href={credit.licenceUrl} className="link">
                  {credit.licence}
                </a>
                , via Wikimedia Commons.
              </p>
            </div>
            <div className="max-w-[60ch] md:col-span-7">
              <p>Used for: {credit.usedFor}</p>
              <p>Changes: {credit.changes}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function CreditsPage() {
  return (
    <PlainPage>
      <h1 className="text-title">Credits</h1>
      <p className="mt-5 max-w-[60ch]">
        Thank you to everyone who shared their work. They have no link with CODAQ and do not endorse it.
      </p>
      <List title="Clips and sound" credits={clipCredits} />
      <List title="Photographs" credits={photoCredits} />
      <section className="mt-14 md:mt-20">
        <h2 className="text-[clamp(1.5rem,2.6vw,2.25rem)] font-extrabold tracking-[-0.025em]">Typefaces</h2>
        <p className="mt-4 max-w-[60ch]">
          Schibsted Grotesk and Space Mono, both under the{" "}
          <a href="https://openfontlicense.org" className="link">
            SIL Open Font License 1.1
          </a>
          .
        </p>
      </section>
    </PlainPage>
  );
}
