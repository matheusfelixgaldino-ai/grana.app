import { defineConfig, devices } from '@playwright/test';

/**
 * Testes de layout real (posição da navegação, overflow, axe por largura) contra o build de produção.
 * A largura e o tema são escolhidos em cada teste por `abrir()` (e2e/apoio.ts).
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:3200',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run start -- -p 3200',
    url: 'http://localhost:3200',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
