import { describe, expect, it } from "vitest";
import { emailProblem, signupSchema } from "@/lib/waitlist/schema";

describe("sign-up schema", () => {
  it("trims and lower-cases the address, and turns an empty role into null", () => {
    expect(signupSchema.parse({ email: "  Ana@Example.COM ", role: "" })).toEqual({ email: "ana@example.com", role: null });
  });
  it.each(["", "   ", "ana", "ana@", "ana@example", "a b@example.com", `${"a".repeat(250)}@example.com`])(
    "refuses %j with a message",
    (email) => expect(emailProblem({ email, role: "" })).toMatch(/\.$/),
  );
  it("asks for an address when it is empty or missing", () => {
    expect(emailProblem({ email: "", role: "" })).toBe("Enter your email address.");
    expect(emailProblem({ email: null, role: "" })).toBe("Enter your email address.");
  });
  it("refuses a role that is not offered", () => {
    expect(signupSchema.safeParse({ email: "ana@example.com", role: "admin" }).success).toBe(false);
  });
});
