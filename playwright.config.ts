import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.PORT || 4173)
const host = process.env.HOST || '127.0.0.1'
const configuredBaseUrl = process.env.UI_BASE_URL || process.env.BASE_URL
const localBaseUrl = `http://${host}:${port}`
const liveIntegration = process.env.WMS_LIVE_INTEGRATION === '1'

export default defineConfig({
  testDir: './tests',
  testMatch: liveIntegration ? '**/integration.spec.ts' : '**/app.spec.ts',
  reporter: [
    ['list'],
    [
      'json',
      {
        outputFile:
          process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'playwright-report.json',
      },
    ],
  ],
  use: {
    baseURL: configuredBaseUrl || localBaseUrl,
    ...devices['Desktop Chrome'],
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  ...(configuredBaseUrl
    ? {}
    : {
        webServer: {
          command: `npm run start -- --host ${host} --port ${port} --bypass-lock`,
          url: localBaseUrl,
          reuseExistingServer: !process.env.CI,
          env: {
            VITE_API_BASE_URL:
              process.env.VITE_API_BASE_URL ||
              process.env.API_BASE_URL ||
              'http://127.0.0.1:8000/api',
          },
        },
      }),
})
