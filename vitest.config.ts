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
    // Os dois caches foram desligados por uma hipótese que se mostrou errada: a causa da issue #2 era a letra do
    // drive. Religar é uma decisão em aberto. Ver docs/issues/flaky-vitest-current-suite.md.
    cache: false,
    fsModuleCache: false,
  },
});
