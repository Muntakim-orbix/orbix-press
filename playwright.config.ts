import { defineConfig, devices } from "@playwright/test";

export const E2E_DEMO_PASSWORD = "e2e-demo-password";

const port = 3100;
const baseURL = `http://127.0.0.1:${String(port)}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  outputDir: "test-results",
  use: {
    baseURL,
    trace: "on-first-retry",
    // Animations settle instantly, so axe checks colours as users finally see them.
    reducedMotion: "reduce",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-webkit", use: { ...devices["iPhone 14"] } },
  ],
  // A production build against a fresh, seeded PGlite database (no external services).
  webServer: {
    command: `rm -rf .data/e2e && npm run db:seed && npm run build && npm run start -- -p ${String(port)}`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: {
      APP_ENV: "e2e",
      APP_URL: baseURL,
      DB_DRIVER: "pglite",
      PGLITE_DATA_DIR: ".data/e2e",
      EMAIL_DRIVER: "console",
      BLOB_DRIVER: "fs",
      DEMO_PASSWORD: E2E_DEMO_PASSWORD,
    },
  },
});
