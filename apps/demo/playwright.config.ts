import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;

/**
 * End-to-end tests run against the production static export (`npm run build` first).
 * The flags below ask Chromium for the software rasteriser (SwiftShader), which is what makes
 * WebGL work in a headless container. They ask for it on a machine with a GPU too: these tests
 * check behaviour, not speed, so they should see the same renderer everywhere. (Not yet run on
 * a GPU machine.)
 */
export default defineConfig({
  testDir: "./tests/e2e",
  // Playwright empties its output folder on every run: keep it away from the other reports
  // (quality gate logs, Lighthouse, screenshots) that also live in test-results/.
  outputDir: "./test-results/playwright",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["json", { outputFile: "test-results/e2e.json" }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
    launchOptions: {
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist",
      ],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    // viewports.spec.ts sets its own screen sizes: once is enough.
    { name: "mobile", use: { ...devices["Pixel 7"] }, testIgnore: /viewports\.spec\.ts/ },
  ],
  webServer: {
    command: `node scripts/serve-out.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
