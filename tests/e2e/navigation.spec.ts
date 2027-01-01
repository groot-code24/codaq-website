import { expect, test } from "./fixtures";

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("works by keyboard: opens, traps focus, locks scroll, closes on Escape", async ({ page }) => {
    await page.goto("/");
    const opener = page.getByRole("button", { name: "Open menu" });
    await opener.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu).toBeVisible();
    expect(await menu.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });

    const stops: string[] = [];
    for (let i = 0; i < 12; i++) {
      stops.push(await page.evaluate(() => {
        const active = document.activeElement;
        return active?.closest("dialog") ? (active.getAttribute("aria-label") ?? active.textContent ?? "") : "OUTSIDE";
      }));
      await page.keyboard.press("Tab");
    }
    expect(stops).not.toContain("OUTSIDE");
    expect(new Set(stops)).toEqual(new Set(["Close menu", "Vision", "How it works", "Prototype", "FAQ", "Join the waitlist"]));

    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("closes on choosing a link and goes there", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).press("Enter");
    const menu = page.getByRole("dialog", { name: "Menu" });
    await menu.getByRole("link", { name: "Prototype" }).press("Enter");
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#prototype$/);
    await expect(page.locator("#prototype-title")).toBeInViewport();
  });
});

test("the bar turns cream after 80 pixels", async ({ page }) => {
  await page.goto("/");
  const bar = page.locator("header");
  await expect(bar).toHaveAttribute("data-bar", "false");
  await page.mouse.wheel(0, 60);
  await page.waitForTimeout(200);
  await expect(bar).toHaveAttribute("data-bar", "false");
  await page.mouse.wheel(0, 60);
  await expect(bar).toHaveAttribute("data-bar", "true");
});

test("skip link is the first stop", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

for (const id of ["vision", "how-it-works", "prototype", "faq", "waitlist"]) {
  test(`#${id} lands exactly`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    // Under the bar (80px), except the waitlist, whose own curve goes to the top.
    const expected = id === "waitlist" ? 0 : 80;
    const top = () => page.locator(`#${id}`).evaluate((el) => Math.round(el.getBoundingClientRect().top));
    await page.goto(`/#${id}`);
    await expect.poll(async () => Math.abs((await top()) - expected)).toBeLessThanOrEqual(1);
    // Links to the waitlist open the popup instead: see waitlist.spec.ts.
    if (id === "waitlist") return;
    await page.goto("about:blank");
    await page.goto("/");
    await page.locator(`a[href$="#${id}"]:visible`).first().click();
    await expect.poll(async () => Math.abs((await top()) - expected)).toBeLessThanOrEqual(1);
  });
}
