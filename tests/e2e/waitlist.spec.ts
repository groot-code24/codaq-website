import { bareAppPort, secrets } from "../support/env.mjs";
import { address, contact, expect, join, linkIn, mailTo, makeOlder, record, stubTurnstile, success, test } from "./fixtures";

test("sign up, confirm with one press, then unsubscribe with one press", async ({ page }) => {
  const email = address("Ana");
  await join(page, email, "Researcher");
  await expect(success(page)).toBeFocused();

  const saved = await record(email.toLowerCase());
  expect(saved).toMatchObject({ status: "pending", role: "researcher" });
  const [mail] = await mailTo(email.toLowerCase());
  const confirmPath = linkIn(mail!, "confirm");
  expect(confirmPath).not.toContain(saved!.token_hash!);

  // Opening the link, as a mail scanner would, changes nothing.
  const response = await page.goto(confirmPath);
  expect(response!.headers()["referrer-policy"]).toBe("no-referrer");
  expect(response!.headers()["x-robots-tag"]).toContain("noindex");
  expect((await record(email.toLowerCase()))!.status).toBe("pending");

  await page.getByRole("button", { name: "Confirm my place" }).click();
  await expect(page.getByRole("heading", { name: "You’re on the list." })).toBeFocused();
  expect((await record(email.toLowerCase()))!.status).toBe("confirmed");

  // The booking email and the newsletter list follow by themselves.
  await expect.poll(async () => (await mailTo(email.toLowerCase())).map((m) => m.subject)).toEqual([
    "Confirm your place on the CODAQ waitlist",
    "Your place in the CODAQ presale is booked",
  ]);
  await expect.poll(() => contact(email.toLowerCase())).toEqual({ unsubscribed: false, segments: ["CODAQ waitlist"] });

  // The link works once.
  await page.goto(confirmPath);
  await page.getByRole("button", { name: "Confirm my place" }).click();
  await expect(page.getByRole("heading", { name: "This link doesn’t work any more." })).toBeVisible();

  await page.goto(linkIn(mail!, "unsubscribe"));
  expect(await record(email.toLowerCase())).toBeDefined();
  await page.getByRole("button", { name: "Leave and delete my details" }).click();
  await expect(page.getByRole("heading", { name: "You’ve left the list." })).toBeVisible();
  expect(await record(email.toLowerCase())).toBeUndefined();
  expect(await contact(email.toLowerCase())).toBeNull();
});

test("the daily job repeats a newsletter sign-up that failed, and is closed to strangers", async ({ page, request }) => {
  const email = address("listdown");
  await join(page, email);
  await expect(success(page)).toBeVisible();
  await page.goto(linkIn((await mailTo(email))[0]!, "confirm"));
  await page.getByRole("button", { name: "Confirm my place" }).click();
  await expect(page.getByRole("heading", { name: "You’re on the list." })).toBeVisible();
  await expect.poll(async () => (await mailTo(email)).length).toBe(2);
  await page.waitForTimeout(300);
  expect(await contact(email)).toBeNull();

  await makeOlder(email);
  expect((await request.get("/api/cron")).status()).toBe(401);
  const run = () => request.get("/api/cron", { headers: { authorization: `Bearer ${secrets.CRON_SECRET}` } });
  expect((await run()).status()).toBe(200);
  expect(await contact(email)).toEqual({ unsubscribed: false, segments: ["CODAQ waitlist"] });
  await run();
  expect(await mailTo(email)).toHaveLength(2);
});

test("use another address: back to an empty form that works", async ({ page }) => {
  const wrong = address("wrong");
  await join(page, wrong);
  await expect(page.locator("#waitlist").getByText(wrong)).toBeVisible();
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

test("a confirmed address sees exactly the same message, and gets a different email", async ({ page }) => {
  const email = address();
  await join(page, email);
  await expect(success(page)).toBeVisible();
  const first = await page.locator("#waitlist").innerText();
  await page.goto(linkIn((await mailTo(email))[0]!, "confirm"));
  await page.getByRole("button", { name: "Confirm my place" }).click();
  await expect(page.getByRole("heading", { name: "You’re on the list." })).toBeVisible();

  await join(page, email);
  await expect(success(page)).toBeVisible();
  expect(await page.locator("#waitlist").innerText()).toBe(first);
  await expect.poll(async () => (await mailTo(email)).map((m) => m.subject)).toContain("You’re already on the CODAQ waitlist");
  expect((await record(email))!.status).toBe("confirmed");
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
  expect(await mailTo(email)).toHaveLength(1);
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
  expect(await mailTo(email)).toHaveLength(3);
});

for (const [what, prefix] of [["the database fails", "dbdown"], ["the email is refused", "maildown"]] as const) {
  test(`server error when ${what}: never success, address and role kept, retry possible`, async ({ page }) => {
    const email = address(prefix);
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
}

test("a failed spam check saves nothing", async ({ page }) => {
  await stubTurnstile(page, "robot");
  const email = address();
  const form = await join(page, email);
  await expect(form.getByText("We couldn’t check that you’re a person.")).toBeVisible();
  expect(await record(email)).toBeUndefined();
});

test("missing environment variables give a clear error", async ({ page }) => {
  await page.goto(`http://localhost:${bareAppPort}/#waitlist`);
  const form = page.getByRole("form", { name: "Join the waitlist" });
  await form.getByLabel("Email").fill(address());
  await form.getByRole("button").click();
  await expect(form.getByText("Sign-up isn’t switched on yet, so nothing was saved.")).toBeVisible();
});

test("broken links explain what to do", async ({ page }) => {
  await page.goto("/confirm");
  await expect(page.getByRole("link", { name: "Go to the waitlist" })).toHaveAttribute("href", "/#waitlist");
  await page.goto("/unsubscribe?token=0b9f2f5e-6a53-4d0e-9d0b-3a1f8f9a7c11.forged");
  await page.getByRole("button", { name: "Leave and delete my details" }).click();
  await expect(page.getByRole("heading", { name: "This link isn’t complete." })).toBeVisible();
});
