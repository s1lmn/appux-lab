import { defineConfig } from "@playwright/test";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const port = process.env.APPUX_TEST_PORT ?? "4273";
export default defineConfig({
  testDir: "./tests", testMatch:"*.spec.mjs", forbidOnly: !!process.env.CI,
  fullyParallel:false, workers:1, timeout:30000,
  reporter: [["list"], ["html",{open:"never"}]],
  use: {
    baseURL: `http://127.0.0.1:${port}`, serviceWorkers:"block",
    launchOptions: { executablePath, args: executablePath ? ["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"] : [] },
    screenshot:"only-on-failure"
  },
  webServer: { command: `PORT=${port} node scripts/serve.mjs`, url: `http://127.0.0.1:${port}`, reuseExistingServer:false }
});
