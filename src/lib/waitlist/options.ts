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
export const consentVersion = "2026-12-29";
export const consentText = "Only CODAQ updates. Leave any time.";

export type SignupResult =
  | { status: "success" }
  | { status: "invalid"; message: string }
  | { status: "limited" }
  | { status: "error"; reason: "not_configured" | "spam_check" | "server" };
