import { defineConfig } from "@playwright/test";

// Browser tests run against a fake backend (tests/e2e/fake-backend.ts): no real data is touched.
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: "http://127.0.0.1:3030", viewport: { width: 390, height: 844 } },
  webServer: {
    command: "npx vite --host 127.0.0.1 --port 3030 --strictPort",
    url: "http://127.0.0.1:3030",
    env: { VITE_SUPABASE_URL: "http://fake.test", VITE_SUPABASE_PUBLISHABLE_KEY: "fake" },
  },
});
