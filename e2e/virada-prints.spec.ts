import { test } from '@playwright/test';
import { abrir, semear, type Estado, type Tema } from './apoio';

/** Prints da virada do mês e do saldo negativo. Só com PRINTS_DIR: `npx cross-env PRINTS_DIR=docs/prints/virada-do-mes/depois npx playwright test e2e/virada-prints.spec.ts`. */
const DIR = process.env.PRINTS_DIR;
test.skip(!DIR, 'defina PRINTS_DIR para gerar os prints');

/** R$ 1.000,00 em 28/12 e R$ 600,00 de aluguel, dia 30, sem pagar: o que o app mostra em 01/01. */
const ALUGUEL: Estado = {
  ajuste: { valor: 100000, definidoEm: '2026-12-28T10:00:00-03:00' },
  contas: [{ id: 'aluguel', descricao: 'Aluguel', valor: 60000, diaVencimento: 30, desde: '2026-12' }],
  lancamentos: [],
};

for (const [px, width, height] of [[390, 390, 844], [1024, 1024, 768]])
  for (const tema of ['light', 'dark'] as Tema[]) {
    const nome = `${px}-${tema === 'dark' ? 'escuro' : 'claro'}`;
    test(`print: aluguel em 01/01 ${nome}`, async ({ page }) => {
      await semear(page, ALUGUEL);
      await abrir(page, '/', { largura: { width, height }, tema, agora: new Date('2027-01-01T12:00:00-03:00') });
      await page.evaluate(() => document.fonts.ready);
      const altura = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width, height: Math.max(altura, height) });
      await page.screenshot({ animations: 'disabled', path: `${DIR}/aluguel-01-01-${nome}.png` });
    });
    test(`print: primeira tela ${nome}`, async ({ page }) => {
      await abrir(page, '/', { largura: { width, height }, tema });
      await page.getByLabel('Saldo atual').fill('50,00');
      // Antes desta mudança, a caixa não existia.
      const caixa = page.getByRole('checkbox', { name: 'Estou no negativo' });
      if (await caixa.count()) await caixa.check();
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ animations: 'disabled', path: `${DIR}/primeira-tela-${nome}.png` });
    });
  }
