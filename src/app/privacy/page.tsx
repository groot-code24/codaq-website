import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PlainPage } from "@/components/plain-page";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What the CODAQ waitlist saves, why, who handles it, and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-3 border-t-2 border-navy/15 py-8 md:grid-cols-12">
      <h2 className="text-[clamp(1.25rem,2vw,1.625rem)] leading-tight font-extrabold tracking-[-0.02em] md:col-span-4">
        {title}
      </h2>
      <div className="max-w-[65ch] space-y-4 md:col-span-8">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  const mail = (
    <a href={`mailto:${site.contactEmail}`} className="link wrap-anywhere">
      {site.contactEmail}
    </a>
  );
  return (
    <PlainPage>
      <h1 className="text-title">Privacy</h1>
      <p className="mt-5 mb-12 max-w-[60ch]">
        We save as little as we can: enough to write to you about CODAQ, and nothing else. Last changed on 1
        January 2027.
      </p>
      <Part title="Who is responsible">
        <p>
          {site.legalName} runs this website and the waitlist. Write to {mail}.
        </p>
      </Part>
      <Part title="What we save">
        <p>
          If you join the waitlist: your email address, what you chose under “I am a...” if you chose something, when
          you joined and confirmed, and which version of the consent text you saw.
        </p>
        <p>
          To stop abuse, we also keep a scrambled form (a keyed hash) of your email address and IP address for each
          attempt. It cannot be turned back into the original by reading it, and it is deleted within two days.
        </p>
      </Part>
      <Part title="Why">
        <p>
          To keep your place in the presale of the CODAQ collar, and to send you our newsletter and product offers,
          because you asked for them and confirmed it. We do not sell your details or use them for anything else.
        </p>
      </Part>
      <Part title="Who handles it for us">
        <p>
          Vercel hosts this website. Neon stores the waitlist. Resend sends our emails and keeps the newsletter list.
          Cloudflare Turnstile checks that the form is used by a person; for that it receives your IP address and
          technical details about your browser. These companies may handle data outside your country.
        </p>
      </Part>
      <Part title="How long">
        <p>
          Until you leave. If you never confirm, your details are deleted about 30 days after your confirmation link
          expires.
        </p>
      </Part>
      <Part title="Cookies and tracking">
        <p>We set no cookies of our own, and use no analytics and no advertising trackers.</p>
      </Part>
      <Part title="Your choices">
        <p>
          Every email has a link to unsubscribe. The one in your confirmation emails also deletes your record and your
          place in the presale; the one in a newsletter only stops our emails. You can also ask us for a copy of your
          details, a correction or deletion at {mail}. Depending on where you live, you may also complain to
          your data protection authority.
        </p>
      </Part>
    </PlainPage>
  );
}
