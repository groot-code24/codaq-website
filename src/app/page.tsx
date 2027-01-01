import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Faq } from "@/components/sections/faq";
import { Hero } from "@/components/sections/hero";
import { HowItWorks } from "@/components/sections/how-it-works";
import { Prototype } from "@/components/sections/prototype";
import { RoadAhead } from "@/components/sections/road-ahead";
import { TheFilm } from "@/components/sections/the-film";
import { TheGuess } from "@/components/sections/the-guess";
import { Vision } from "@/components/sections/vision";
import { Waitlist } from "@/components/sections/waitlist";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <Navbar overHero />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <TheFilm />
        <TheGuess />
        <Vision />
        <HowItWorks />
        <Prototype />
        <RoadAhead />
        <Faq />
        <Waitlist />
      </main>
      <Footer />
    </>
  );
}
