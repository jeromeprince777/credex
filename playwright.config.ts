import { defineConfig } from "@playwright/test";
const remote = process.env.TEST_URL;
const baseURL = remote || "http://127.0.0.1:8787";
export default defineConfig({
  testDir: "tests",
  use: { baseURL, browserName: "chromium" },
  webServer: remote
    ? undefined
    : {
        command:
          "node node_modules/wrangler/bin/wrangler.js dev --local --port 8787",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 90000,
      },
});
