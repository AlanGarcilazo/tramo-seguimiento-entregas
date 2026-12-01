import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  timeout: 45000,
  use: { baseURL: 'http://127.0.0.1:4320', trace: 'retain-on-failure' },
  webServer: process.env.TRAMO_TEST_RUNNING_PACKAGE === '1' ? undefined : {
    command: 'node scripts/start.mjs',
    url: 'http://127.0.0.1:4320/api/health',
    timeout: 45000,
    reuseExistingServer: !process.env.CI,
    env: { PORT: '4320' },
  },
});
