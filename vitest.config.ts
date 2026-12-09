process.env.TZ = 'America/Sao_Paulo';

import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    // Cache de resultados desligado: com ele, criar um arquivo de teste novo quebra a execução seguinte
    // ("failed to find the current suite"). Ver docs/issues/flaky-vitest-current-suite.md.
    cache: false,
    // Cache de módulos em disco também desligado: o flaky reapareceu com só `cache: false`.
    fsModuleCache: false,
  },
});
