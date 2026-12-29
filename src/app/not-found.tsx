import type { Metadata } from "next";
import Link from "next/link";
import { PlainPage } from "@/components/plain-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PlainPage centred>
      <h1 className="max-w-[14ch] text-hero">We looked. We listened. No page here.</h1>
      <p className="mt-6 max-w-[34rem]">The address may be wrong, or the page may have moved.</p>
      <Link href="/" className="btn mt-8 bg-blue text-cream hover:bg-deep-blue">
        Back to CODAQ
      </Link>
    </PlainPage>
  );
}
