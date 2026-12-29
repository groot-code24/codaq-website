// Screenshots for design review: node scripts/shoot.mjs <outDir> <baseUrl> [WxH ...] [--full]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const [out = "reports/shots", base = "http://localhost:3000", ...rest] = process.argv.slice(2);
const full = rest.includes("--full");
const sizes = rest.filter((a) => /^\d+x\d+$/.test(a)).map((a) => a.split("x").map(Number));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
await Promise.all(
  (sizes.length ? sizes : [[390, 844], [1440, 900]]).map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: full ? "reduce" : "no-preference" });
    page.on("console", (m) => m.type() === "error" && console.log(width, m.text()));
    await page.goto(base, { waitUntil: "load" });
    if (full) {
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < total; y += height) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
        await page.waitForTimeout(120);
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    }
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `${out}/${width}x${height}${full ? "-full" : ""}.png`, fullPage: full });
  }),
);
await browser.close();
