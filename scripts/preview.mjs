// Runs next in preview mode: stand-ins replace owner values that are not filled in yet.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const [command = "dev", ...rest] = process.argv.slice(2);
const port = process.env.PORT ?? "3000";
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [next, command, ...rest], {
  stdio: "inherit",
  env: { ...process.env, CODAQ_PREVIEW_ORIGIN: process.env.CODAQ_PREVIEW_ORIGIN ?? `http://localhost:${port}` },
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 1));
