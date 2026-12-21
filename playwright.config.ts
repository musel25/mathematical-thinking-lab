import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4319', ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  webServer: { command: 'npx vite preview --port 4319 --strictPort', url: 'http://localhost:4319', reuseExistingServer: false },
})
