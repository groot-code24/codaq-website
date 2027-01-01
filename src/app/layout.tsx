import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk, Space_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { JoinPopup } from "@/components/join-popup";
import { site, siteDescription, siteTitle } from "@/config/site";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });
const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: "700",
  variable: "--font-space-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.domain || "http://localhost:3000"),
  title: { default: siteTitle, template: "%s | CODAQ" },
  description: siteDescription,
  applicationName: "CODAQ",
  openGraph: { type: "website", siteName: "CODAQ", title: siteTitle, description: siteDescription, url: "/", locale: "en_GB" },
  twitter: { card: "summary_large_image", title: siteTitle, description: siteDescription },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#3139FB", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${schibsted.variable} ${spaceMono.variable}`}>
      <body className="font-sans text-body antialiased">
        <noscript>
          <style>{`.site-header{position:absolute}.js-only{display:none!important}main>section{content-visibility:visible!important}`}</style>
        </noscript>
        <a
          href="#main"
          className="btn fixed top-2 left-2 z-50 -translate-y-24 bg-navy text-cream focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
        <JoinPopup />
      </body>
    </html>
  );
}
