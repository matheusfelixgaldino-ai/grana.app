import { defineConfig, devices } from '@playwright/test';

/**
 * Testes de layout real (posição da navegação, overflow, axe por largura) contra o build de produção.
 * A largura e o tema são escolhidos em cada teste por `abrir()` (e2e/apoio.ts).
 * Porta: 3200, ou a de PORTA_E2E (`npx cross-env PORTA_E2E=3300 npm run test:e2e`), para rodar
 * dois checkouts ao mesmo tempo sem um reaproveitar o servidor do outro.
 */
const PORTA = process.env.PORTA_E2E ?? '3200';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORTA}`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORTA}`,
    url: `http://localhost:${PORTA}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
