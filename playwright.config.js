// Playwright config: serves the repo root with Python's static server (like GitHub Pages does).
const { defineConfig, devices } = require('@playwright/test');
const PORT = 8123;
const BASE = process.env.BASE_URL || `http://localhost:${PORT}/`;

module.exports = defineConfig({
  testDir: 'tests',
  reporter: 'list',
  use: { baseURL: BASE },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.BASE_URL ? undefined : {
    command: `python3 -m http.server ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: true,
  },
});
