import Link from "next/link";
import { site } from "@/config/site";
import { Wordmark } from "./wordmark";

export function Footer() {
  const link = "inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline";
  return (
    <footer className="on-dark bg-navy text-cream">
      <div className="shell pt-16 pb-[max(2rem,env(safe-area-inset-bottom))] md:pt-24">
        <Wordmark className="h-auto w-full" />
        <div className="mt-6 flex flex-col justify-between gap-6 md:mt-10 md:flex-row md:items-end">
          <p className="max-w-[26ch] text-[clamp(1.25rem,2vw,1.75rem)] leading-snug font-semibold">
            Building AI for a world where animals are better understood.
          </p>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-7">
              <li>
                <Link href="/privacy" prefetch={false} className={link}>
                  Privacy
                </Link>
              </li>
              {/* Credits link hidden for now. The three clips are CC BY, so they must be credited somewhere visitors can find.
              <li>
                <Link href="/credits" prefetch={false} className={link}>
                  Credits
                </Link>
              </li>
              */}
              <li>
                <a href={`mailto:${site.contactEmail}`} className={link}>
                  Contact
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
