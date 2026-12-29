// Vitest cannot start on Windows when the terminal is at "d:\" instead of "D:\".
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { realpathSync } from "node:fs";

const real = realpathSync.native(join(dirname(fileURLToPath(import.meta.url)), ".."));
const root = real.replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const vitest = join(root, "node_modules", "vitest", "vitest.mjs");
process.exit(spawnSync(process.execPath, [vitest, "run", ...process.argv.slice(2)], { cwd: root, stdio: "inherit" }).status ?? 1);
