import type { Metadata } from "next";
import { PlainPage } from "@/components/plain-page";
import { PressOnce } from "@/components/press-once";
import { pressConfirm } from "@/lib/waitlist/actions";

export const metadata: Metadata = {
  title: "Confirm your place",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ConfirmPage({ searchParams }: PageProps<"/confirm">) {
  const { token } = await searchParams;
  return (
    <PlainPage centred>
      <PressOnce
        action={pressConfirm}
        token={typeof token === "string" ? token : ""}
        button="Confirm my place"
        busy="Confirming..."
        messages={{
          idle: {
            title: "Confirm your place in the presale.",
            text: "Press the button to book it. You’ll also get our newsletter and product offers by email. You pay nothing now.",
          },
          done: {
            title: "You’re on the list.",
            text: "Your place in the presale is booked. A confirmation email is on its way to you.",
          },
          bad_link: {
            title: "This link doesn’t work any more.",
            text: "Each link works once, for 48 hours. If you have already confirmed, you’re on the list. If not, join again and we’ll send a new link.",
          },
        }}
      />
    </PlainPage>
  );
}
