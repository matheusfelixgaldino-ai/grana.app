import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrir, coletarErros, semear, type Estado, type Tema } from './apoio';

/** R$ 1.000,00 em 28/12 e R$ 600,00 de aluguel, dia 30, sem pagar. Gravado na versão nova, com `desde`. */
const ALUGUEL: Estado = {
  ajuste: { valor: 100000, definidoEm: '2026-12-28T10:00:00-03:00' },
  contas: [{ id: 'aluguel', descricao: 'Aluguel', valor: 60000, diaVencimento: 30, desde: '2026-12' }],
  lancamentos: [],
};
const PRIMEIRO_DE_JANEIRO = new Date('2027-01-01T12:00:00-03:00');

for (const largura of ['celular', 'notebook'] as const)
  for (const tema of ['light', 'dark'] as Tema[])
    test(`conta atrasada: axe e ações de 48px, ${largura} ${tema}`, async ({ page }) => {
      await semear(page, ALUGUEL);
      await abrir(page, '/', { largura, tema, agora: PRIMEIRO_DE_JANEIRO });
      const secao = page.getByRole('region', { name: 'Ainda falta pagar' });
      await expect(secao.getByText('Atrasada: venceu em 30/12')).toBeVisible();
      for (const b of await secao.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
    });

test('pelo teclado: pagar dezembro deixa janeiro, com o foco no título e o Desfazer ao alcance do Tab', async ({ page }) => {
  await semear(page, ALUGUEL);
  await abrir(page, '/', { largura: 'celular', agora: PRIMEIRO_DE_JANEIRO });
  await page.getByRole('button', { name: /^Marcar como paga\s?: Aluguel, venceu em 30\/12$/ }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Ainda vence este mês' })).toBeFocused();
  await expect(page.getByText('"Aluguel" de dezembro marcada como paga')).toBeVisible();
  await expect(page.getByText('Faltam 200 reais para fechar o mês')).toBeAttached();
  // A conta de janeiro, os cartões de baixo e, por fim, o aviso, que espera enquanto a pessoa anda pelo Tab.
  const desfazer = page.getByRole('button', { name: 'Desfazer' });
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(desfazer).toBeFocused({ timeout: 200 });
  }).toPass({ intervals: [0] });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Ainda falta pagar' }).getByRole('listitem')).toHaveCount(2);
});

test('360px com fonte a 200%: as duas ações do atraso cabem', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  await semear(page, ALUGUEL);
  await abrir(page, '/', { largura: { width: 360, height: 740 }, agora: PRIMEIRO_DE_JANEIRO });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const secao = page.getByRole('region', { name: 'Ainda falta pagar' });
  const limite = (await secao.boundingBox())!;
  for (const b of await secao.getByRole('button').all()) {
    const c = (await b.boundingBox())!;
    expect(c.x + c.width).toBeLessThanOrEqual(limite.x + limite.width);
  }
});

test('gasto agendado: o saldo de Ajustes não muda, o R$ por dia cai e o gráfico abre sem erro', async ({ page }) => {
  const erros = coletarErros(page);
  await semear(page, { ajuste: { valor: 100000, definidoEm: '2026-12-10T09:00:00-03:00' }, contas: [], lancamentos: [] });
  await abrir(page, '/lancamentos', { largura: 'celular', agora: new Date('2026-12-10T12:00:00-03:00') });
  await page.getByLabel('Valor').fill('300');
  await page.getByLabel('Data').fill('2026-12-20');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Lançamento salvo em 20/12. O valor fica reservado até lá.')).toBeVisible();
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByText('R$ 1.000,00')).toBeVisible();
  await page.getByRole('link', { name: 'Início' }).click();
  await expect(page.getByText('Você pode gastar hoje 31 reais e 81 centavos por dia')).toBeAttached();
  await page.clock.setFixedTime(new Date('2026-12-20T12:00:00-03:00'));
  await page.reload();
  await expect(page.getByText('Você pode gastar hoje 58 reais e 33 centavos por dia')).toBeAttached();
  await expect(page.getByRole('slider', { name: 'Dia do mês' })).toHaveAttribute('aria-valuetext', /saldo R\$\s700,00/);
  expect(erros).toEqual([]);
});
