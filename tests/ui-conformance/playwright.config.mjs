import { defineConfig } from "@playwright/test";

// `npm run ui:conformance` (from tests/ui-conformance): evidence for
// visual-engineering/UI-LAYOUT-INTERACTION@1.0.0 against static-site/ with the
// pinned Forma assets installed (forma.lock). Chromium only: text scaling uses
// the DevTools protocol. Evidence is written to
// artifacts/ui-conformance/evidence.json at the repository root.
const port = Number(process.env.UI_CONFORMANCE_PORT ?? 4472);
const executablePath = process.env.UI_CONFORMANCE_CHROMIUM || undefined;

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.mjs",
  outputDir: "../../artifacts/ui-conformance/results",
  fullyParallel: true,
  // The machine and CI runners are shared: keep concurrency low.
  workers: Number(process.env.UI_CONFORMANCE_WORKERS ?? 2),
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [[process.env.CI ? "line" : "list"], ["./evidence-reporter.mjs"]],
  timeout: 60_000,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: executablePath ? { executablePath } : {}
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: {
    command: "node serve.mjs",
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
    env: { UI_CONFORMANCE_PORT: String(port) }
  }
});
