/**
 * Owner-supplied values. Fill in all four; the production build fails until you do.
 * Nothing here is secret. Secrets go in environment variables (see .env.example).
 */
const owner = {
  /** The live address, with https:// and no slash at the end. codaq.space redirects to www. */
  domain: "https://www.codaq.space",
  /** Where visitors can write to you. Shown on the site and used as reply-to. */
  contactEmail: "contact@codaq.space",
  /** The address emails are sent from. Its domain must be verified in Resend. */
  senderAddress: "contact@codaq.space",
  /** The person or company responsible for the data. Shown on the privacy page. */
  legalName: "CODAQ",
};

/**
 * Preview mode (npm run dev / build:preview) shows obvious stand-ins, so the site can be
 * worked on and tested before the values exist. It is refused for a production deployment.
 */
const previewOrigin =
  process.env.VERCEL_ENV === "production" ? undefined : process.env.CODAQ_PREVIEW_ORIGIN;

const standIns: typeof owner = {
  domain: previewOrigin ?? "",
  contactEmail: "contact-not-set@example.invalid",
  senderAddress: "sender-not-set@example.invalid",
  legalName: "[legal name not set]",
};

export const site: Readonly<typeof owner> = previewOrigin
  ? {
      domain: previewOrigin,
      contactEmail: owner.contactEmail || standIns.contactEmail,
      senderAddress: owner.senderAddress || standIns.senderAddress,
      legalName: owner.legalName || standIns.legalName,
    }
  : owner;

export const siteTitle = "CODAQ: AI for a world where animals are better understood";
export const siteDescription =
  "CODAQ is building AI that looks and listens, so animals can be better understood. We're starting with dogs. Early research: join the waitlist.";

const looksRight: Record<keyof typeof owner, (value: string) => boolean> = {
  domain: (v) => /^https:\/\/[^/\s]+$/.test(v) || (Boolean(previewOrigin) && v === previewOrigin),
  contactEmail: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  senderAddress: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  legalName: (v) => v.trim().length > 1,
};

/** Called by next.config.ts when a production build starts. */
export function assertSiteConfig(config: Readonly<typeof owner> = site): void {
  const bad = (Object.keys(looksRight) as (keyof typeof owner)[]).filter(
    (key) => !looksRight[key](config[key]),
  );
  if (bad.length > 0) {
    throw new Error(
      `CODAQ cannot be built for production yet.\n` +
        `Missing or invalid in website/src/config/site.ts: ${bad.join(", ")}.\n` +
        `Fill these in, or use "npm run build:preview" for a local test build.`,
    );
  }
}
