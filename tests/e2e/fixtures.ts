import { randomInt, randomUUID } from "node:crypto";
import { expect, test as base, type Page } from "@playwright/test";
import { servicesPort } from "../support/env.mjs";

interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}
interface Fixtures {
  /** Fails the test on any console error or uncaught exception. */
  quietConsole: string[];
}

/** Cloudflare's script, replaced: it hands over a token, "person" unless told otherwise. */
export async function stubTurnstile(page: Page, token = "person") {
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `(() => { let give; window.turnstile = {
        render: (el, o) => { give = () => setTimeout(() => o.callback(${JSON.stringify(token)}), 30); give(); return "w1"; },
        reset: () => give(), remove: () => {} }; })();`,
    }),
  );
}

export const test = base.extend<Fixtures>({
  quietConsole: [
    async ({ page }, provide) => {
      const problems: string[] = [];
      page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
      page.on("pageerror", (error) => problems.push(error.message));
      await provide(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
  page: async ({ page }, provide) => {
    // Each test is its own visitor, so the per-IP limit does not join them up.
    await page.setExtraHTTPHeaders({ "x-real-ip": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
    await stubTurnstile(page);
    await provide(page);
  },
});
export { expect };

const services = `http://127.0.0.1:${servicesPort}/test`;
export const address = (prefix = "ana") => `${prefix}-${randomUUID().slice(0, 8)}@example.com`;
export const mailTo = async (to: string) => (await (await fetch(`${services}/emails?to=${to}`)).json()) as Mail[];
export const record = async (email: string) =>
  ((await (await fetch(`${services}/record?email=${email}`)).json()) as { role: string | null; welcomed_at: string | null; newsletter_at: string | null }[])[0];

export const contact = async (email: string) =>
  (await (await fetch(`${services}/contact?email=${email}`)).json()) as { unsubscribed: boolean; segments: string[] } | null;
export const makeOlder = (email: string) => fetch(`${services}/age?email=${email}`);

export const popup = (page: Page) => page.getByRole("dialog", { name: /CODAQ family/ });

/** Opens the popup with the button in the opening section. */
export async function openPopup(page: Page, url = "/") {
  await page.goto(url);
  const button = page.locator("main section").first().getByRole("link", { name: "Join the waitlist" });
  // Before the page's JavaScript runs, the link only scrolls.
  await expect(async () => {
    if (!(await popup(page).isVisible())) await button.click({ timeout: 2000 });
    await expect(popup(page)).toBeVisible({ timeout: 1500 });
  }).toPass();
  return page.getByRole("form", { name: "Join the waitlist" });
}

export async function join(page: Page, email: string, role?: string) {
  const form = await openPopup(page);
  await form.getByLabel("Email").fill(email);
  if (role) await form.getByText(role, { exact: true }).click();
  await form.getByRole("button", { name: "Join the waitlist" }).click();
  return form;
}
export const linkIn = (mail: Mail, path: string) => new RegExp(`http://localhost:\\d+(/${path}\\?token=\\S+)`).exec(mail.text)![1]!;
export const success = (page: Page) => page.getByRole("heading", { name: "Thank you! Welcome to the CODAQ family." });
