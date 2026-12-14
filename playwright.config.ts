import { defineConfig, devices } from "@playwright/test";

const PORT = 3417;

// Runs against the Node build in demo mode: no model key, answers replayed from recordings.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "off" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run build:node && npm run start:node",
    url: `http://127.0.0.1:${PORT}/radiografia`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: { PORT: String(PORT), HOST: "127.0.0.1", BOLETE_AI_MODE: "demo", GEMINI_API_KEY: "" },
  },
});
