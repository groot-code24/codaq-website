// Draws the share image and the icons. Run again after changing the hero: node scripts/make-images.mjs
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const iconSvg = readFileSync("src/app/icon.svg", "utf8");
const browser = await chromium.launch({ channel: "chrome" });

const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
await page.route("**/*.js*", (route) => route.abort()); // keep React from redrawing the page
await page.goto(base);
await page.evaluate(() => {
  const section = document.querySelector("#hero-title").closest("section");
  const line = section.querySelector(".wave-in").innerHTML;
  const edge = section.querySelector(":scope > svg").outerHTML;
  const mark = document.querySelector("header svg").outerHTML;
  document.body.innerHTML = `<div style="position:relative;width:1200px;height:630px;overflow:hidden;background:#3139FB;color:#FFFCEC">
    <div id="mark" style="position:absolute;left:64px;top:52px">${mark}</div>
    <div style="position:absolute;left:58px;top:158px;font-size:112px;white-space:nowrap;line-height:.98;letter-spacing:-.035em;font-weight:800">They’ve always had<br>something to say.</div>
    <div style="position:absolute;right:70px;top:46px;transform:rotate(5deg);background:#FB3A4D;color:#000354;border-radius:5px;padding:15px 20px;outline:1.5px solid #000354;outline-offset:-5px;font:700 19px/1.2 var(--font-mono)">Early research ·<br>Starting with dogs</div>
    <div id="line" style="position:absolute;left:0;top:424px;width:1200px;height:96px">${line}</div>
    <div style="position:absolute;left:0;right:0;bottom:-1px;color:#FFFCEC">${edge}</div></div>`;
  document.querySelector("#mark svg").setAttribute("style", "height:44px;width:auto");
});
await page.waitForTimeout(400);
await page.screenshot({ path: "src/app/opengraph-image.png" });

const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
await icon.setContent(`<style>body{margin:0;background:#3139FB}svg{display:block;width:180px;height:180px}</style>${iconSvg}`);
await icon.screenshot({ path: "src/app/apple-icon.png" });
await browser.close();
