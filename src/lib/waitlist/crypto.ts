import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const looksLikeToken = (token: unknown): token is string =>
  typeof token === "string" && /^[\w-]{43}$/.test(token);

/** Keyed hash. The label keeps hashes made for one purpose useless for another. */
export const keyedHash = (secret: string, label: "ip" | "email" | "unsubscribe", value: string) =>
  createHmac("sha256", secret).update(`${label}:${value}`).digest("base64url");

/** Unsubscribe links are signed instead of stored: they must work for as long as the email exists. */
export const unsubscribeToken = (secret: string, id: string) =>
  `${id}.${keyedHash(secret, "unsubscribe", id)}`;

export function readUnsubscribeToken(secret: string, token: unknown): string | null {
  if (typeof token !== "string") return null;
  const [id, signature, ...rest] = token.split(".");
  if (!id || !signature || rest.length > 0 || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const given = Buffer.from(signature);
  const expected = Buffer.from(keyedHash(secret, "unsubscribe", id));
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}
