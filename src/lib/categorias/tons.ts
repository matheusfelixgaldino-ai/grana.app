import type { ChaveCor } from './catalogo';

/**
 * Hex dos tons de categoria (DESIGN.md › Categorias). Fonte única do teste de contraste;
 * globals.css repete os mesmos valores, e um teste confere que batem.
 */
export const TONS_HEX: Record<ChaveCor, { ink: string; tint: string; night: string; nightTint: string }> = {
  ambar: { ink: '#8A5A00', tint: '#FBF0D9', night: '#F2C46B', nightTint: '#3A2C12' },
  oliva: { ink: '#5A6812', tint: '#EEF2D5', night: '#C5D67A', nightTint: '#2B3115' },
  azul: { ink: '#1F5FA8', tint: '#E3EEFA', night: '#8DBDF2', nightTint: '#16273D' },
  magenta: { ink: '#A02C7A', tint: '#F9E4F1', night: '#F29AD3', nightTint: '#3D1A33' },
  ardosia: { ink: '#4F5D6B', tint: '#E9EDF1', night: '#B5C1CC', nightTint: '#262C33' },
};

/** Classes do fundo e do ícone de cada tom. Strings literais, para o Tailwind gerar as classes. */
const CLASSES: Record<ChaveCor, string> = {
  ambar: 'bg-cat-ambar-tint text-cat-ambar-ink',
  oliva: 'bg-cat-oliva-tint text-cat-oliva-ink',
  azul: 'bg-cat-azul-tint text-cat-azul-ink',
  magenta: 'bg-cat-magenta-tint text-cat-magenta-ink',
  ardosia: 'bg-cat-ardosia-tint text-cat-ardosia-ink',
};

export const classesTom = (cor: ChaveCor) => CLASSES[cor];
