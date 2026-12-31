import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const isCI = !!process.env.CI;

// bddgen turns .feature files into specs inside this generated folder.
const bddTestDir = defineBddConfig({
  features: 'features/**/*.feature',
  // The fixtures file is listed so bddgen imports our extended `test` into the specs.
  steps: ['fixtures/**/*.ts', 'steps/**/*.ts'],
});

export default defineConfig({
  testDir: bddTestDir,
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // The target is a public third-party site: keep the load low.
  workers: 2,
  reporter: [
    ['list'],
    ['./reporters/passedAfterError.ts'],
    ['allure-playwright', { resultsDir: 'allure-results' }],
  ],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://automationexercise.com',
    // The site marks its form controls with data-qa (checked on /login).
    testIdAttribute: 'data-qa',
    trace: 'retain-on-first-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // Offline checks of the test code itself. No retries: a failure here is never the site.
    { name: 'unit', testDir: './tests/unit', retries: 0 },
    // API specs are plain Playwright tests and run once, without a browser,
    // one request at a time.
    { name: 'api', testDir: './tests/api', workers: 1 },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'pixel-8', use: { ...devices['Pixel 8'] } },
    { name: 'iphone-16', use: { ...devices['iPhone 16'] } },
  ],
});
