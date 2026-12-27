import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, estadoDemo, semear, TODAS, type Tema } from './apoio';

const CENARIOS: { nome: string; rota: string; demo: boolean; preparar?: (page: Page) => Promise<void> }[] = [
  { nome: 'primeiro saldo', rota: '/', demo: false },
  { nome: 'Início', rota: '/', demo: true },
  { nome: 'Lançamentos', rota: '/lancamentos', demo: true },
  { nome: 'Ajustes', rota: '/ajustes', demo: true },
  { nome: 'Lançamentos filtrado', rota: '/lancamentos?categoria=comida', demo: true },
  { nome: 'filtro sem gastos', rota: '/lancamentos?categoria=outros', demo: true },
  {
    nome: 'sugestão de categoria', rota: '/lancamentos', demo: true,
    preparar: (page) => page.getByLabel('Descrição').fill('Ônibus'),
  },
  {
    nome: 'formulário de categoria aberto', rota: '/ajustes', demo: true,
    preparar: (page) => page.getByRole('button', { name: 'Editar Lazer' }).click(),
  },
  {
    nome: 'aviso de exclusão', rota: '/ajustes', demo: true,
    preparar: async (page) => {
      await page.getByRole('button', { name: 'Editar Lazer' }).click();
      await page.getByRole('button', { name: 'Excluir categoria' }).click();
    },
  },
  {
    nome: 'escolha ao sair do exemplo', rota: '/lancamentos', demo: true,
    preparar: async (page) => {
      await page.getByLabel('Valor').fill('15,00');
      await page.getByLabel('Descrição').fill('Pão');
      await page.getByRole('button', { name: 'Salvar' }).click();
      await page.getByRole('button', { name: 'Começar com meus dados' }).click();
    },
  },
];
const TEMAS: Tema[] = ['light', 'dark'];

for (const c of CENARIOS)
  for (const largura of TODAS)
    for (const tema of TEMAS)
      test(`axe: ${c.nome} em ${largura} (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
        if (c.demo) await semear(page, estadoDemo());
        await abrir(page, c.rota, { largura, tema });
        await c.preparar?.(page);
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });
