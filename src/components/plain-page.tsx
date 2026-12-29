import type { ReactNode } from "react";
import { Footer } from "./footer";
import { Navbar } from "./navbar";

export function PlainPage({ children, centred = false }: { children: ReactNode; centred?: boolean }) {
  return (
    <>
      <Navbar />
      <main id="main" tabIndex={-1} className={`shell flex min-h-[80svh] flex-col pt-32 pb-24 outline-none md:pt-44 md:pb-36 ${centred ? "items-start justify-center" : ""}`}>
        {children}
      </main>
      <Footer />
    </>
  );
}
