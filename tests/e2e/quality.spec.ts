import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { address, expect, join, openPopup, popup, success, test } from "./fixtures";

const sizes = [
  [280, 653], [320, 568], [360, 640], [390, 844], [430, 932], [600, 960], [768, 1024], [820, 1180], [1024, 768], [1280, 800],
  [1366, 768], [1440, 900], [1920, 1080], [2560, 1440], [667, 375], [844, 390],
] as const;
const pages = ["/", "/privacy", "/credits", "/unsubscribe?token=x"] as const;

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = page.viewportSize()!.height;
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(60);
  }
}

for (const [width, height] of sizes) {
  test(`${width}x${height}: nothing sticks out, targets are big enough, first screen is complete`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of pages) {
      await page.goto(path);
      await scrollThrough(page);
      const report = await page.evaluate(() => {
        const wide = document.documentElement.clientWidth;
        const shown = (el: Element) => {
          const box = el.getBoundingClientRect();
          return box.width > 1 && box.height > 1 && !el.closest("[aria-hidden=true], dialog:not([open]), .sr-only");
        };
        const name = (el: Element) => `${el.tagName} ${(el.textContent ?? "").trim().slice(0, 40)}`;
        const text = [...document.querySelectorAll("h1,h2,h3,p,li,a,button,label,summary,input,select")].filter(shown);
        return {
          scrollable: document.documentElement.scrollWidth - wide,
          bodyWide: document.body.scrollWidth - wide,
          outside: text.filter((el) => {
            const box = el.getBoundingClientRect();
            return !(el.textContent ?? "").includes("Skip to") && (box.left < -1 || box.right > wide + 1);
          }).map(name),
          cutOff: text.filter((el) => el.tagName !== "SELECT" && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).display !== "inline").map(name),
          small: [...document.querySelectorAll("a,button,input,select,summary")].filter(shown)
            .filter((el) => getComputedStyle(el).display !== "inline")
            .filter((el) => el.getBoundingClientRect().height < 44 || el.getBoundingClientRect().width < 44).map(name),
          smallInputs: [...document.querySelectorAll("input:not([type=hidden]),select")].filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).map(name),
        };
      });
      expect(report, path).toEqual({ scrollable: 0, bodyWide: 0, outside: [], cutOff: [], small: [], smallInputs: [] });
    }
    {
      await page.goto("/");
      const hero = page.locator("section").first();
      for (const item of [hero.getByRole("heading", { level: 1 }), hero.getByText("CODAQ is building AI"), hero.getByText("Early research"), hero.getByRole("link", { name: "Join the waitlist" })]) {
        await expect(item.first()).toBeInViewport({ ratio: 1 });
      }
    }
    // The tilted stamp must not cover any other words or buttons.
    await page.goto("/");
    await page.waitForTimeout(900);
    const covered = await page.evaluate(() => {
      const stamp = document.querySelector(".stamp-in")!.getBoundingClientRect();
      const hero = document.querySelector("section")!;
      const range = document.createRange();
      return [...hero.querySelectorAll("h1, p:not(.stamp-in), a")].filter((el) => {
        range.selectNodeContents(el);
        return [...range.getClientRects()].some((box) => {
          // Letters are shorter than their line, so ignore the edge of each line box.
          const slack = box.height * 0.2;
          return box.left < stamp.right && box.right > stamp.left && box.top + slack < stamp.bottom && box.bottom - slack > stamp.top;
        });
      }).map((el) => el.textContent);
    });
    expect(covered).toEqual([]);
  });
}

for (const [width, height] of sizes) {
  test(`the product at ${width}x${height}: whole, large and sharp`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#waitlist");
    const panel = page.locator("[data-product]");
    await panel.scrollIntoViewIfNeeded();
    const pictures = panel.getByRole("img");
    await expect(pictures).toHaveCount(2);
    await expect.poll(() => pictures.evaluateAll((all) => all.every((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
    const report = await panel.evaluate((el) => {
      const frame = el.getBoundingClientRect();
      return {
        width: frame.width,
        height: frame.height,
        pictures: [...el.querySelectorAll("img")].map((img) => {
          const box = img.getBoundingClientRect();
          return {
            inside: box.left >= frame.left && box.right <= frame.right && box.top >= frame.top && box.bottom <= frame.bottom,
            stretched: Math.abs(box.width / box.height / (Number(img.getAttribute("width")) / Number(img.getAttribute("height"))) - 1) > 0.01,
            sharp: img.naturalWidth >= box.width * 0.98,
          };
        }),
      };
    });
    expect(report.pictures).toEqual([0, 1].map(() => ({ inside: true, stretched: false, sharp: true })));
    expect(report.height, "fits under the menu bar").toBeLessThanOrEqual(height - 64);
    expect(report.width, "is not small").toBeGreaterThanOrEqual(Math.min(width * 0.42, (height - 80) * 1.08, 560));
  });
}

// When Cloudflare wants a click, its box shows: at least 300px wide when flexible, 150px when compact.
for (const width of [280, 320, 360, 390, 768, 1440]) {
  test(`the spam check box fits inside the form at ${width}px`, async ({ page }) => {
    await page.route("https://challenges.cloudflare.com/**", (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: `window.turnstile = { render: (el, o) => {
          const box = document.createElement("div");
          box.id = "spam-box";
          box.style.cssText = o.size === "compact" ? "width:150px;height:140px" : "width:100%;min-width:300px;height:65px";
          el.append(box); return "w1"; }, reset: () => {}, remove: () => {} };`,
      }),
    );
    await page.setViewportSize({ width, height: 800 });
    await openPopup(page);
    await expect(page.locator("#spam-box")).toBeVisible();
    await page.waitForTimeout(500);
    const box = (await page.locator("#spam-box").boundingBox())!;
    const form = (await page.getByRole("form", { name: "Join the waitlist" }).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(form.x - 0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(form.x + form.width + 0.5);
  });
}

for (const [width, height] of [[390, 844], [1440, 900]] as const) {
  for (const path of [...pages, "/404-please"]) {
    test(`axe ${width}: ${path}`, async ({ page, quietConsole }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      if (path === "/404-please") quietConsole.length = 0; // the browser reports the 404 itself
      await scrollThrough(page);
      for (const summary of await page.locator("summary").all()) await summary.click();
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
}

for (const [width, height] of sizes) {
  test(`popup at ${width}x${height}: fits, everything can be reached, also after joining`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const check = async (state: string, last: string) => {
      const report = await popup(page).evaluate((dialog) => {
        const frame = dialog.getBoundingClientRect();
        const scroller = dialog.firstElementChild!;
        const items = [...dialog.querySelectorAll("h2,p,a,button,label,legend,input:not([name=website],[type=radio])")].filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width > 1 && box.height > 1 && !el.closest("[aria-hidden=true], .sr-only");
        });
        const name = (el: Element) => `${el.tagName} ${(el.textContent ?? "").trim().slice(0, 40)}`;
        return {
          insideScreen: frame.left >= 0 && frame.right <= innerWidth && frame.top >= 0 && frame.bottom <= innerHeight + 0.5,
          sideways: scroller.scrollWidth - scroller.clientWidth,
          outside: items.filter((el) => el.getBoundingClientRect().left < frame.left || el.getBoundingClientRect().right > frame.right + 0.5).map(name),
          small: items.filter((el) => el.matches("a,button,input") && getComputedStyle(el).display !== "inline")
            .filter((el) => el.getBoundingClientRect().height < 44 || el.getBoundingClientRect().width < 44).map(name),
        };
      });
      expect(report, state).toEqual({ insideScreen: true, sideways: 0, outside: [], small: [] });
      const end = popup(page).getByText(last);
      await end.scrollIntoViewIfNeeded();
      await expect(end, state).toBeInViewport({ ratio: 0.99 });
      await expect(popup(page).getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
    };
    await openPopup(page);
    await check("form", "How we use your details");
    await page.getByLabel("Email").fill(address());
    await page.getByRole("form").getByRole("button").click();
    await expect(success(page)).toBeInViewport({ ratio: 1 });
    await check("thank you", "Use another address");
  });
}

test("axe: the popup, its errors, the thank-you and the open menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const check = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id);
  const form = await openPopup(page);
  expect(await check()).toEqual([]);
  await form.getByRole("button").click();
  await expect(page.getByText("Enter your email address.")).toBeVisible();
  expect(await check()).toEqual([]);
  await join(page, address());
  await expect(success(page)).toBeVisible();
  expect(await check()).toEqual([]);
  await page.getByRole("button", { name: "Back to the site" }).click();
  await page.getByRole("button", { name: "Open menu" }).click();
  expect(await check()).toEqual([]);
});

test("clips load only when near, play while visible, and can be paused", async ({ page }) => {
  const clips: string[] = [];
  page.on("request", (r) => r.url().includes("/clips/") && clips.push(r.url()));
  await page.goto("/");
  await page.waitForTimeout(500);
  expect(clips).toEqual([]);
  await page.locator("#prototype").scrollIntoViewIfNeeded();
  const video = page.locator("#prototype video");
  const paused = () => video.evaluate((v: HTMLVideoElement) => v.paused);
  await expect.poll(paused).toBe(false);
  await page.locator("#prototype").getByRole("button", { name: "Pause video" }).click();
  await expect.poll(paused).toBe(true);
  await page.locator("#prototype").getByRole("button", { name: "Turn sound on" }).click();
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(false);
  expect(clips.some((c) => c.includes("cows"))).toBe(false);
});

for (const [width, height, version] of [[390, 844, "tall"], [844, 390, "wide"], [1280, 800, "wide"]] as const) {
  test(`the film at ${width}x${height}: waits for a press, then plays the ${version} version with sound`, async ({ page }) => {
    const films: string[] = [];
    page.on("request", (r) => r.url().includes("/clips/film") && films.push(r.url()));
    await page.setViewportSize({ width, height });
    await page.goto("/#film");
    await page.waitForTimeout(500);
    expect(films).toEqual([]);
    const video = page.locator("#film video");
    const box = (await page.locator("#film video").boundingBox())!;
    if (version === "wide") expect(box.height).toBeLessThanOrEqual(height);
    await page.getByRole("button", { name: /Play the film/ }).click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.3);
    const state = await video.evaluate((v: HTMLVideoElement) => ({ muted: v.muted, controls: v.controls, src: v.currentSrc, tracks: v.textTracks.length }));
    expect(state).toMatchObject({ muted: false, controls: true, tracks: 1 });
    expect(state.src).toContain(`film-${version}.mp4`);
    await expect(video).toBeFocused();
  });
}

test("reduced motion: no autoplay, nothing hidden", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#prototype video").or(page.locator("#prototype")).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  expect(await page.locator("#prototype video").evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  expect(await page.evaluate(() => [...document.querySelectorAll("main *")].filter((el) => el.tagName !== "VIDEO" && getComputedStyle(el).opacity === "0").length)).toBe(0);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
});

test("evidence appears step by step and ends complete", async ({ page }) => {
  await page.goto("/");
  const answer = page.getByText("Not sure what this means.");
  const opacity = () => answer.evaluate((el) => Number(getComputedStyle(el.closest("li")!).opacity));
  await expect.poll(opacity).toBe(0);
  await answer.scrollIntoViewIfNeeded();
  await expect.poll(opacity, { timeout: 5000 }).toBe(1);
  for (const text of ["Dog found in 10 of 12 frames", "Dog sound heard: bark 0.58", "Behaviour seen: sit in 6 frames, stand in 2"]) {
    await expect(page.getByText(text)).toBeVisible();
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("everything can be read, and the form gives another way", async ({ page }) => {
    await page.goto("/");
    for (const text of ["Not sure what this means.", "The road ahead", "Building AI for a world"]) {
      await page.getByText(text).last().scrollIntoViewIfNeeded();
      await expect(page.getByText(text).last()).toBeInViewport();
    }
    // Playwright's text search skips <noscript>, so find it by element.
    const note = page.locator("#waitlist noscript p");
    await note.scrollIntoViewIfNeeded();
    await expect(note).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
    // The buttons still lead somewhere: to that note.
    await page.goto("/");
    await page.locator("main section").first().getByRole("link", { name: "Join the waitlist" }).click();
    await expect(page).toHaveURL(/#waitlist$/);
    await expect(note).toBeInViewport();
    expect(await page.locator("li.step").evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity))).toEqual(["1", "1", "1", "1"]);
  });
});

test("search and sharing information, security headers", async ({ page, request }) => {
  const response = await page.goto("/");
  await expect(page).toHaveTitle("CODAQ: AI for a world where animals are better understood");
  await expect(page.locator("link[rel=canonical]")).toHaveCount(1);
  await expect(page.locator("meta[property='og:image:width']")).toHaveAttribute("content", "1200");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
  for (const path of ["/robots.txt", "/sitemap.xml", "/icon.svg"]) expect((await request.get(path)).status(), path).toBe(200);
  expect((await request.get("/nothing-here")).status()).toBe(404);
});

test("no forbidden claims in the words on any page", async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    const words = await page.evaluate(() => {
      const copy = document.body.cloneNode(true) as HTMLElement;
      copy.querySelectorAll("script, style, noscript").forEach((el) => el.remove());
      return copy.textContent ?? "";
    });
    expect(words, path).not.toMatch(/breakthrough|revolutionary|decode|\baccura|world.s first|\d+\s?%/i);
    // "translator" appears once, in the question that is answered with "No."
    expect((words.match(/translat/gi) ?? []).length, path).toBe(path === "/" ? 1 : 0);
  }
});
