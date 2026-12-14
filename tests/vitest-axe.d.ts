import 'vitest';
import type { AxeMatchers } from 'vitest-axe/matchers';

// Tipos do matcher registrado em tests/setup.ts (o extend-expect do vitest-axe 0.1.0 não os aplica ao Vitest 5).
declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars
  interface Assertion<T = unknown> extends AxeMatchers {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
