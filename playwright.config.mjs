import { defineConfig } from '@playwright/test';

const windowsPackage = process.env.TRAMO_WINDOWS_PACKAGE;

export default defineConfig({
  testDir: './tests/browser',
  timeout: 45000,
  use: { baseURL: 'http://127.0.0.1:4320', trace: 'retain-on-failure' },
  webServer: {
    command: windowsPackage ? '.\\Iniciar-Tramo.cmd' : 'node scripts/start.mjs',
    cwd: windowsPackage,
    url: 'http://127.0.0.1:4320/api/health',
    timeout: 45000,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: '4320',
      ...(process.env.TRAMO_WINDOWS_PROGRAM_FILES && {
        PROGRAMFILES: process.env.TRAMO_WINDOWS_PROGRAM_FILES,
        PATH: 'C:\\ruta-de-prueba;'.repeat(600),
      }),
    },
  },
});
