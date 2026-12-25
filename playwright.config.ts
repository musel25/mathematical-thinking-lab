import { defineConfig, devices } from '@playwright/test'
import { API } from './e2e/api'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: API.MATHLAB_ORIGIN, ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  webServer: [
    { command: 'node server/api.mjs serve', url: `http://127.0.0.1:${API.MATHLAB_PORT}/api/health`, env: API, reuseExistingServer: false },
    { command: 'npx vite preview --port 4319 --strictPort', url: API.MATHLAB_ORIGIN, env: API, reuseExistingServer: false },
  ],
})
