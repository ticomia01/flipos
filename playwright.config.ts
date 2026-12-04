import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

// Usa o Chrome do sistema quando o Chromium do Playwright não pôde ser baixado.
const chrome = process.env.PW_CHROME ?? (existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined);
const launchOptions = chrome ? { executablePath: chrome } : {};

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://127.0.0.1:3100", locale: "pt-BR", launchOptions },
  webServer: {
    command: "pnpm build && pnpm start -p 3100",
    url: "http://127.0.0.1:3100/dev/ui",
    reuseExistingServer: true,
    timeout: 240_000,
    env: { NEXT_PUBLIC_E2E: "1" },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions } },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions } },
  ],
});
