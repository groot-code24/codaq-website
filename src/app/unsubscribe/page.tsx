import type { Metadata } from "next";
import { PlainPage } from "@/components/plain-page";
import { PressOnce } from "@/components/press-once";
import { site } from "@/config/site";
import { pressUnsubscribe } from "@/lib/waitlist/actions";

export const metadata: Metadata = {
  title: "Leave the waitlist",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  const { token } = await searchParams;
  return (
    <PlainPage centred>
      <PressOnce
        action={pressUnsubscribe}
        token={typeof token === "string" ? token : ""}
        button="Leave and delete my details"
        busy="Deleting..."
        messages={{
          idle: {
            title: "Leave the waitlist?",
            text: "Press the button and we’ll delete your email address and your place in the presale. You’ll get no more emails from us.",
          },
          done: {
            title: "You’ve left the list.",
            text: "Your details are deleted. You’re welcome back any time.",
          },
          bad_link: {
            title: "This link isn’t complete.",
            text: `Open the link from the email again, or write to ${site.contactEmail} and we’ll delete your details.`,
          },
        }}
      />
    </PlainPage>
  );
}
