import { defineConfig } from "@playwright/test";

/**
 * These end-to-end tests need a real Supabase project (see README.md) and a
 * running `next dev`/`next start` server — there is no Docker/Supabase CLI
 * local stack in the environment this project was scaffolded in, so these
 * have been written but not executed. Set PLAYWRIGHT_BASE_URL and the
 * Supabase env vars, then run `npm run test:e2e`.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
