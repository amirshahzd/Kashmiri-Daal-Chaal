
import { defineConfig, devices } from '@playwright/test';
import { defineBddProject } from 'playwright-bdd';

export default defineConfig({
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: 'list',

  use: {
    baseURL: 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      testDir: './Testing/UI',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      ...defineBddProject({
        name: 'bdd-chromium',
        features: './Testing/UI/**/*.feature',
        steps: [
          './Testing/UI/**/*.steps.ts',
          './Testing/UI/support/fixtures.ts',
     ],
        featuresRoot: './Testing/UI',
      }),
      use: { ...devices['Desktop Chrome'] },
    },
  ],


webServer: [
  {
    command: 'npm run dev',
    cwd: './backend',
    url: 'http://127.0.0.1:4001/health',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  {
    command: 'npm run dev:web',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
],

});
