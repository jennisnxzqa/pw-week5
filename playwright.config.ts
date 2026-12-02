import { defineConfig } from "@playwright/test";

// Read .env if it exists (Node 20.12+). No .env is fine: tests then skip what needs a token.
try {
  process.loadEnvFile(".env");
} catch (error) {
  // no .env file yet
}

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.BASE_URL || "https://gorest.co.in/public/v3/",
    extraHTTPHeaders: { Accept: "application/json" },
  },
});
