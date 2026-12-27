import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4181'
export default defineConfig({
  testDir: './tests',
  timeout: 45000,
  workers: 2,
  use: {
    baseURL,
    channel: 'chrome',
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4181 --strictPort',
    url: baseURL,
    reuseExistingServer: true,
  },
})
