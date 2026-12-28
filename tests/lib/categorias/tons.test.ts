import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { TONS } from '@/lib/categorias/catalogo';
import { TONS_HEX } from '@/lib/categorias/tons';

function luminancia(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

function matiz(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

const distancia = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** Matizes reservadas (DESIGN.md): coral, menta e âmbar = estados da régua, violeta = marca. */
const RESERVADAS = { coral: 8, menta: 160, ambar: 39, violeta: 256 };
const PAPER = '#F5F3FB';
const SURFACE = '#FFFFFF';
const NIGHT = '#0F0918';
const NIGHT_SURFACE = '#1C132B';

describe('tons de categoria', () => {
  it('existe um hex para cada tom do catálogo', () => {
    expect(Object.keys(TONS_HEX)).toEqual(Object.keys(TONS));
  });

  it.each(Object.entries(TONS_HEX))('%s passa AA nos dois temas', (_tom, t) => {
    for (const fundo of [SURFACE, PAPER, t.tint]) expect(contraste(t.ink, fundo)).toBeGreaterThanOrEqual(4.5);
    for (const fundo of [NIGHT, NIGHT_SURFACE, t.nightTint]) expect(contraste(t.night, fundo)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.entries(TONS_HEX))('%s fica a pelo menos 30° das cores de estado e da marca', (tom, t) => {
    for (const [nome, reservada] of Object.entries(RESERVADAS)) {
      // Exceção da Category Rule: o âmbar de categoria pinta só o ícone, sempre com o nome ao lado.
      if (tom === 'ambar' && nome === 'ambar') continue;
      expect(distancia(matiz(t.ink), reservada)).toBeGreaterThanOrEqual(30);
    }
  });

  it('globals.css usa os mesmos hex nos dois temas', () => {
    const css = readFileSync('src/app/globals.css', 'utf8');
    const [claro, escuro] = css.split('@media (prefers-color-scheme: dark)');
    for (const [tom, t] of Object.entries(TONS_HEX)) {
      expect(claro).toContain(`--cat-${tom}-ink: ${t.ink};`);
      expect(claro).toContain(`--cat-${tom}-tint: ${t.tint};`);
      expect(escuro).toContain(`--cat-${tom}-ink: ${t.night};`);
      expect(escuro).toContain(`--cat-${tom}-tint: ${t.nightTint};`);
    }
  });
});
