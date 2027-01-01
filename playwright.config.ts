import { pathToFileURL } from "node:url";
import { defineConfig } from "@playwright/test";
import { appEnv, appPort, bareAppPort, secrets, servicesPort } from "./tests/support/env.mjs";

const start = (port: number) => `node node_modules/next/dist/bin/next start -p ${port}`;
const preload = pathToFileURL("./tests/support/redirect-fetch.mjs").href;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // More browsers at once is slower: each one draws the whole page without a graphics card.
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${appPort}`,
    // The Chrome already on this computer. Set PW_CHANNEL=chromium after "npx playwright install chromium".
    channel: process.env.PW_CHANNEL ?? "chrome",
    screenshot: "only-on-failure",
  },
  webServer: [
    { command: "node tests/support/services.ts", url: `http://127.0.0.1:${servicesPort}` },
    {
      command: start(appPort),
      url: `http://localhost:${appPort}`,
      env: { ...appEnv, ...secrets, TEST_SERVICES_PORT: String(servicesPort), NODE_OPTIONS: `--import ${preload}` },
    },
    // The same build with no secrets, to see what a visitor gets when it is not set up.
    {
      command: start(bareAppPort),
      url: `http://localhost:${bareAppPort}`,
      env: { ...appEnv, DATABASE_URL: "", RESEND_API_KEY: "", TURNSTILE_SECRET_KEY: "", WAITLIST_SECRET: "" },
    },
  ],
});
