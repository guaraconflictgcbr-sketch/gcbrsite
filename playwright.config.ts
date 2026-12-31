import { defineConfig } from '@playwright/test';

const endereco = 'http://127.0.0.1:3104';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  use: { baseURL: endereco, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', trace: 'retain-on-failure', channel: process.env.PW_CANAL ?? 'chrome' },
  projects: [
    { name: 'computador', use: { viewport: { width: 1280, height: 860 } } },
    { name: 'celular', use: { viewport: { width: 360, height: 740 } }, testMatch: /(telas|compra)\.spec\.ts/ },
  ],
  webServer: { command: 'node tests/e2e/servidor.mjs', url: `${endereco}/api/saude`, timeout: 60_000, reuseExistingServer: false, gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 } },
});
