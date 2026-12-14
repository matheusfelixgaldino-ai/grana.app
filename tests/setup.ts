import '@testing-library/jest-dom/vitest';
import { afterEach, expect } from 'vitest';
import { cleanup } from '@testing-library/react';
import * as axeMatchers from 'vitest-axe/matchers';

// vitest-axe 0.1.0: `vitest-axe/extend-expect` é um arquivo vazio; os matchers precisam ser registrados aqui.
expect.extend(axeMatchers);

afterEach(() => {
  cleanup();
  localStorage.clear();
});
