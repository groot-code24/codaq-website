import * as z from "zod/mini";
import { roles, type Role } from "./options";

/** One schema, used by the form in the browser and again on the server. */

const roleKeys = Object.keys(roles) as [Role, ...Role[]];

export const signupSchema = z.object({
  email: z
    .string("Enter your email address.")
    .check(
      z.trim(),
      z.toLowerCase(),
      z.minLength(1, { error: "Enter your email address.", abort: true }),
      z.maxLength(254, "That address is too long."),
      z.email("Check the address. It should look like name@example.com."),
    ),
  role: z.union([
    z.enum(roleKeys),
    z.pipe(
      z.literal(""),
      z.transform(() => null),
    ),
  ]),
});

export type Signup = z.infer<typeof signupSchema>;

export function emailProblem(input: unknown): string | null {
  const result = signupSchema.safeParse(input);
  if (result.success) return null;
  return result.error.issues.find((i) => i.path[0] === "email")?.message ?? "Check the form and try again.";
}
