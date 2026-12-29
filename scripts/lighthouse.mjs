// Mobile Lighthouse, three runs, median by performance. Needs a running production build.
// node scripts/lighthouse.mjs http://localhost:3200/
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const url = process.argv[2] ?? "http://localhost:3000/";
const runs = Number(process.argv[3] ?? 3);
mkdirSync("reports", { recursive: true });
const results = [];
let failures = 0;
for (let i = 1; i <= runs; i++) {
  const file = `reports/lighthouse-${i}.json`;
  spawnSync("npx", ["--yes", "lighthouse@13.9.1", url, "--quiet", "--output=json", `--output-path=${file}`, '"--chrome-flags=--headless=new"'], { stdio: ["ignore", "ignore", "inherit"], shell: true });
  const report = JSON.parse(readFileSync(file, "utf8"));
  if (report.runtimeError) {
    console.log(`Run ${i} could not be measured (${report.runtimeError.code}), repeating.`);
    if (++failures > 3) process.exit(1);
    i--;
    continue;
  }
  const score = (id) => Math.round(report.categories[id].score * 100);
  const scripts = report.audits["network-requests"].details.items.filter((r) => r.resourceType === "Script");
  results.push({
    performance: score("performance"), accessibility: score("accessibility"), bestPractices: score("best-practices"), seo: score("seo"),
    lcpSeconds: +(report.audits["largest-contentful-paint"].numericValue / 1000).toFixed(2),
    cls: +report.audits["cumulative-layout-shift"].numericValue.toFixed(3),
    tbtMs: Math.round(report.audits["total-blocking-time"].numericValue),
    scriptKB: Math.round(scripts.reduce((sum, r) => sum + r.transferSize, 0) / 1024),
    failed: Object.values(report.audits).filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== "informative").map((a) => a.id).join(" "),
  });
}
console.table(results, Object.keys(results[0]).slice(0, -1));
results.sort((a, b) => a.performance - b.performance);
console.log("Median:", results[Math.floor(results.length / 2)]);
