import { bareAppPort, secrets } from "../support/env.mjs";
import { address, contact, expect, join, linkIn, mailTo, makeOlder, openPopup, popup, record, stubTurnstile, success, test } from "./fixtures";

test("sign up, get the thank-you email and the newsletter, then unsubscribe with one press", async ({ page }) => {
  const email = address("Ana");
  await join(page, email, "Researcher");
  await expect(success(page)).toBeFocused();
  await expect(popup(page).getByText(email)).toBeVisible();

  // Both follow by themselves, with no link to press.
  await expect.poll(async () => (await mailTo(email.toLowerCase())).map((m) => m.subject)).toEqual(["Thanks for joining the CODAQ family"]);
  await expect.poll(() => contact(email.toLowerCase())).toEqual({ unsubscribed: false, segments: ["CODAQ waitlist"] });
  await expect.poll(async () => (await record(email.toLowerCase()))?.newsletter_at).toBeTruthy();
  expect(await record(email.toLowerCase())).toMatchObject({ role: "researcher" });

  // Opening the link, as a mail scanner would, changes nothing.
  const [mail] = await mailTo(email.toLowerCase());
  const response = await page.goto(linkIn(mail!, "unsubscribe"));
  expect(response!.headers()["referrer-policy"]).toBe("no-referrer");
  expect(response!.headers()["x-robots-tag"]).toContain("noindex");
  expect(await record(email.toLowerCase())).toBeDefined();
  await page.getByRole("button", { name: "Leave and delete my details" }).click();
  await expect(page.getByRole("heading", { name: "You’ve left the list." })).toBeFocused();
  expect(await record(email.toLowerCase())).toBeUndefined();
  expect(await contact(email.toLowerCase())).toBeNull();
});

test("the puppy says thank you and barks, and again when asked", async ({ page }) => {
  // Counts the sounds that really start, and how long after the start they are due.
  await page.addInitScript(() => {
    const starts: { inSeconds: number; length: number }[] = [];
    Object.assign(window, { starts });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when = 0) {
      starts.push({ inSeconds: when - this.context.currentTime, length: this.buffer!.duration });
      start.call(this, when);
    };
  });
  const starts = () => page.evaluate(() => (window as unknown as { starts: { inSeconds: number; length: number }[] }).starts);
  await join(page, address());
  await expect(success(page)).toBeVisible();
  await expect(popup(page).locator(".puppy[data-pose=thanks]")).toBeVisible();
  await expect.poll(starts).toHaveLength(1);
  const [first] = await starts();
  expect(first!.inSeconds).toBeGreaterThan(0);
  expect(first!.inSeconds).toBeLessThanOrEqual(0.36);
  expect(first!.length).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Bark again" }).click();
  await expect.poll(starts).toHaveLength(2);
  await page.getByRole("button", { name: "Back to the site" }).click();
  await expect(popup(page)).toBeHidden();
});

test("the popup opens from every button, and closes with Escape, the cross and a press outside", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const form = await openPopup(page);
  await expect(form.getByLabel("Email")).toBeFocused();
  expect(new URL(page.url()).hash).toBe("");
  await form.getByLabel("Email").fill("half@typed");

  // Tab stays inside.
  await page.getByRole("link", { name: "How we use your details" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.closest("dialog") !== null)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(popup(page)).toBeHidden();
  await expect(page.locator("main section").first().getByRole("link", { name: "Join the waitlist" })).toBeFocused();

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Join the waitlist" }).click();
  await expect(popup(page)).toBeVisible();
  await expect(form.getByLabel("Email")).toHaveValue("half@typed");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(popup(page)).toBeHidden();

  await page.locator("#waitlist").getByRole("link", { name: "Join the waitlist" }).click();
  await expect(popup(page)).toBeVisible();
  await page.waitForTimeout(500);
  await page.mouse.click(10, 450);
  await expect(popup(page)).toBeHidden();

  // On another page, and from the phone menu.
  await page.goto("/privacy");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Join the waitlist" }).click();
  await expect(popup(page)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/privacy");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Join the waitlist" }).click();
  await expect(popup(page)).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
});

test("a program that fills in the hidden field is refused", async ({ page }) => {
  const email = address();
  const form = await openPopup(page);
  await form.getByLabel("Email").fill(email);
  await form.locator("input[name=website]").fill("https://spam.example", { force: true });
  await form.getByRole("button", { name: "Join the waitlist" }).click();
  await expect(form.getByText("We couldn’t check that you’re a person.")).toBeVisible();
  expect(await record(email)).toBeUndefined();
});

test("the daily job repeats a newsletter sign-up that failed, and is closed to strangers", async ({ page, request }) => {
  const email = address("listdown");
  await join(page, email);
  await expect(success(page)).toBeVisible();
  await expect.poll(async () => (await mailTo(email)).length).toBe(1);
  await page.waitForTimeout(500);
  expect(await contact(email)).toBeNull();

  await makeOlder(email);
  expect((await request.get("/api/cron")).status()).toBe(401);
  const run = () => request.get("/api/cron", { headers: { authorization: `Bearer ${secrets.CRON_SECRET}` } });
  expect((await run()).status()).toBe(200);
  expect(await contact(email)).toEqual({ unsubscribed: false, segments: ["CODAQ waitlist"] });
  await run();
  expect(await mailTo(email)).toHaveLength(1);
});

test("an email that fails is sent by the daily job: the place is booked either way", async ({ page }) => {
  const email = address("maildown");
  await join(page, email);
  await expect(success(page)).toBeVisible();
  await expect.poll(() => contact(email)).not.toBeNull();
  expect((await record(email))!.welcomed_at).toBeNull();
});

test("use another address: back to an empty form that works", async ({ page }) => {
  const wrong = address("wrong");
  await join(page, wrong);
  await expect(popup(page).getByText(wrong)).toBeVisible();
  await page.getByRole("button", { name: "Use another address" }).click();
  const form = page.getByRole("form", { name: "Join the waitlist" });
  await expect(form.getByLabel("Email")).toBeFocused();
  await expect(form.getByLabel("Email")).toHaveValue("");
  const right = address("right");
  await form.getByLabel("Email").fill(right);
  await form.getByRole("button").click();
  await expect(success(page)).toBeVisible();
  expect(await record(right)).toBeDefined();
});

test("an address already on the list sees exactly the same message, and gets a different email", async ({ page }) => {
  const email = address();
  await join(page, email);
  await expect(success(page)).toBeVisible();
  const first = await popup(page).innerText();
  await join(page, email);
  await expect(success(page)).toBeVisible();
  expect(await popup(page).innerText()).toBe(first);
  await expect.poll(async () => (await mailTo(email)).map((m) => m.subject)).toEqual([
    "Thanks for joining the CODAQ family", "You’re already in the CODAQ family",
  ]);
});

test("field error: announced, focused, cleared on typing, nothing sent", async ({ page }) => {
  const form = await join(page, "ana@example");
  const field = form.getByLabel("Email");
  await expect(form.getByRole("alert").first()).toHaveText("Check the address. It should look like name@example.com.");
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(/Check the address/);
  await expect(field).toHaveValue("ana@example");
  await field.pressSequentially(".com");
  await expect(field).not.toHaveAttribute("aria-invalid");
  await field.fill("");
  await form.getByRole("button").click();
  await expect(form.getByRole("alert").first()).toHaveText("Enter your email address.");
});

test("sending: the button says so and a second press does nothing", async ({ page }) => {
  const email = address("slow");
  const form = await join(page, email);
  const button = form.getByRole("button");
  await expect(button).toHaveText("Sending...");
  await expect(form).toHaveAttribute("aria-busy", "true");
  await button.press("Enter");
  await expect(success(page)).toBeVisible();
  await expect.poll(() => mailTo(email)).toHaveLength(1);
});

test("too many attempts: says so and keeps the address", async ({ page }) => {
  const email = address();
  for (let i = 0; i < 3; i++) {
    await join(page, email);
    await expect(success(page)).toBeVisible();
    await page.goto("about:blank");
  }
  const form = await join(page, email);
  await expect(form.getByText("That’s a lot of tries.")).toBeVisible();
  await expect(form.getByLabel("Email")).toHaveValue(email);
  await expect.poll(() => mailTo(email)).toHaveLength(3);
});

test("server error when the database fails: never success, address and role kept, retry possible", async ({ page }) => {
  const email = address("dbdown");
  const form = await join(page, email, "Dog owner");
  await expect(form.getByText("you’re not on the list yet")).toBeVisible();
  await expect(success(page)).toHaveCount(0);
  await expect(form.getByLabel("Email")).toHaveValue(email);
  await expect(form.getByRole("radio", { name: "Dog owner" })).toBeChecked();
  const good = address();
  await form.getByLabel("Email").fill(good);
  await form.getByRole("button").click();
  await expect(success(page)).toBeVisible();
  expect(await record(good)).toBeDefined();
});

test("a page from before the last deployment asks for a reload, and then works", async ({ page, quietConsole }) => {
  const email = address();
  await page.route("/", (route) => {
    const headers = route.request().headers();
    return headers["next-action"] ? route.continue({ headers: { ...headers, "next-action": "40".padEnd(42, "e") } }) : route.fallback();
  });
  const form = await join(page, email);
  await expect(form.getByText("updated the site since you opened this page")).toBeVisible();
  expect(await record(email)).toBeUndefined();
  quietConsole.length = 0; // the browser reports the refused request itself
  await page.unroute("/");
  await form.getByRole("button", { name: "Reload the page" }).click();
  await expect(form).toHaveCount(0);
  await join(page, email);
  await expect(success(page)).toBeVisible();
});

test("a failed spam check saves nothing", async ({ page }) => {
  await stubTurnstile(page, "robot");
  const email = address();
  const form = await join(page, email);
  await expect(form.getByText("We couldn’t check that you’re a person.")).toBeVisible();
  expect(await record(email)).toBeUndefined();
});

test("missing environment variables give a clear error", async ({ page }) => {
  const form = await openPopup(page, `http://localhost:${bareAppPort}/`);
  await form.getByLabel("Email").fill(address());
  await form.getByRole("button").click();
  await expect(form.getByText("Sign-up isn’t switched on yet, so nothing was saved.")).toBeVisible();
});

test("broken links explain what to do", async ({ page }) => {
  await page.goto("/unsubscribe");
  await expect(page.getByRole("heading", { name: "This link isn’t complete." })).toBeVisible();
  await page.goto("/unsubscribe?token=0b9f2f5e-6a53-4d0e-9d0b-3a1f8f9a7c11.forged");
  await page.getByRole("button", { name: "Leave and delete my details" }).click();
  await expect(page.getByRole("heading", { name: "This link isn’t complete." })).toBeVisible();
});
