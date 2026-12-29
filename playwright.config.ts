import { defineConfig } from '@playwright/test'

// Uses the browsers already on this computer. Playwright's own copies do not start on every machine.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 55_000,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5199', viewport: { width: 1280, height: 720 }, actionTimeout: 6000, screenshot: 'only-on-failure' },
  outputDir: '.superpowers/e2e',
  projects: [{ name: 'chrome', use: { channel: 'chrome' } }, { name: 'edge', use: { channel: 'msedge' } }],
  webServer: { command: 'npx vite --host 127.0.0.1 --port 5199 --strictPort', url: 'http://127.0.0.1:5199', reuseExistingServer: true },
})
