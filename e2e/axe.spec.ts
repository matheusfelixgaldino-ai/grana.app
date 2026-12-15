import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrir, estadoDemo, semear, TODAS, type Tema } from './apoio';

const CENARIOS = [
  { nome: 'primeiro saldo', rota: '/', demo: false },
  { nome: 'Início', rota: '/', demo: true },
  { nome: 'Lançamentos', rota: '/lancamentos', demo: true },
  { nome: 'Ajustes', rota: '/ajustes', demo: true },
];
const TEMAS: Tema[] = ['light', 'dark'];

for (const c of CENARIOS)
  for (const largura of TODAS)
    for (const tema of TEMAS)
      test(`axe: ${c.nome} em ${largura} (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
        if (c.demo) await semear(page, estadoDemo());
        await abrir(page, c.rota, { largura, tema });
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });
