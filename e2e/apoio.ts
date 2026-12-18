import { expect, type Page } from '@playwright/test';
import { gerarDemo, type DadosDemo } from '../src/lib/dados/demo';
import { CATEGORIAS_INICIAIS, type Categoria } from '../src/lib/categorias/catalogo';

/** As quatro larguras da Fase 2 (DESIGN.md › Layout). */
export const LARGURAS = {
  celular: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  notebook: { width: 1024, height: 768 },
  desktop: { width: 1440, height: 900 },
} as const;
export type Largura = keyof typeof LARGURAS;
export const TODAS: Largura[] = ['celular', 'tablet', 'notebook', 'desktop'];
export type Tema = 'light' | 'dark';

/** Relógio fixo: o demo e os prints não dependem do dia em que os testes rodam. */
export const AGORA = new Date('2026-12-15T12:00:00-03:00');
export const HOJE = '2026-12-15';

export type Estado = Omit<DadosDemo, 'categorias'> & { demo?: boolean; categorias?: Categoria[] };

export function estadoDemo(): Estado {
  return { ...gerarDemo(HOJE, AGORA), demo: true };
}

/** Grava o estado persistido uma vez por aba (navegações seguintes mantêm o que o usuário fez). */
export async function semear(page: Page, estado: Estado) {
  const valor = JSON.stringify({ state: { demo: false, ...estado, categorias: estado.categorias ?? CATEGORIAS_INICIAIS }, version: 2 });
  await page.addInitScript((v) => {
    if (sessionStorage.getItem('grana:semeado')) return;
    localStorage.setItem('grana:v1', v);
    sessionStorage.setItem('grana:semeado', '1');
  }, valor);
}

export async function abrir(page: Page, rota: string, { largura, tema = 'light' }: { largura: Largura | { width: number; height: number }; tema?: Tema }) {
  await page.clock.setFixedTime(AGORA);
  await page.setViewportSize(typeof largura === 'string' ? LARGURAS[largura] : largura);
  await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
  await page.goto(rota);
  await expect(page.locator('main:not([aria-busy])')).toBeVisible();
}
