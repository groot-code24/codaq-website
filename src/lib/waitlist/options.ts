/** Shared values without Zod, so the page can show the form before loading any checks. */
export const roles = {
  owner: "Dog owner",
  researcher: "Researcher",
  professional: "Vet, trainer or shelter",
  partner: "Partner or investor",
  other: "Other",
} as const;

export type Role = keyof typeof roles;

/** Change this whenever the consent wording beside the form changes. */
export const consentVersion = "2027-01-01";
export const consentText =
  "By joining, you agree to get the CODAQ newsletter and product offers by email. Leave any time.";

/** The list in Resend that newsletters and offers go to. Renaming it here starts a new, empty list. */
export const newsletterSegment = "CODAQ waitlist";

/** A hidden field in the form. Only programs fill it in. */
export const trapField = "website";

export type SignupResult =
  | { status: "success" }
  | { status: "invalid"; message: string }
  | { status: "limited" }
  | { status: "error"; reason: "not_configured" | "spam_check" | "outdated" | "server" };
