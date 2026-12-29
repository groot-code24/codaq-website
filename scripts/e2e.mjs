// Builds the site with test values, then runs Playwright. Add --no-build to reuse the last build.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { appEnv } from "../tests/support/env.mjs";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2).filter((a) => a !== "--no-build");
const run = (file, ...rest) =>
  spawnSync(process.execPath, [file, ...rest], { stdio: "inherit", env: { ...process.env, ...appEnv } }).status ?? 1;

if (args.length === process.argv.length - 2) {
  const status = run(require.resolve("next/dist/bin/next"), "build");
  if (status) process.exit(status);
}
process.exit(run(require.resolve("@playwright/test/cli"), "test", ...args));
