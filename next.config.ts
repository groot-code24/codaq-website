import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { assertSiteConfig } from "./src/config/site";

const dev = process.env.NODE_ENV === "development";
const turnstile = "https://challenges.cloudflare.com";

// 'unsafe-inline' is needed for scripts because the landing page is static: Next.js writes
// inline scripts into it, and a per-request nonce would force every visit to be rendered.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${turnstile}${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self'",
  `connect-src 'self' ${turnstile}${dev ? " ws:" : ""}`,
  `frame-src ${turnstile}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

// These two addresses carry a private token, so they are never indexed, cached or sent on.
const privatePage = [
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) assertSiteConfig();
  return {
    poweredByHeader: false,
    agentRules: false,
    experimental: { agentUpgrade: false },
    turbopack: { root: import.meta.dirname },
    images: { formats: ["image/avif", "image/webp"], qualities: [60, 75] },
    async headers() {
      return [
        { source: "/:path*", headers: securityHeaders },
        { source: "/confirm", headers: privatePage },
        { source: "/unsubscribe", headers: privatePage },
        {
          source: "/clips/:path*",
          headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
        },
      ];
    },
  };
}
