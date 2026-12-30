import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4297', locale: 'ko-KR' },
  webServer: {
    command: 'npm run preview -- --port 4297 --strictPort',
    url: 'http://127.0.0.1:4297',
    reuseExistingServer: false,
  },
})
