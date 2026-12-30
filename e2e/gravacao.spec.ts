import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, encher, estadoDemo, fonte200, liberar, semear, type Estado } from './apoio';

const meu = (): Estado => ({ ...estadoDemo(), demo: false });
const AVISO = 'Não deu para salvar neste aparelho. Se você fechar o app agora, perde as últimas mudanças.';
const aviso = (page: Page) => page.getByRole('alert').filter({ hasText: /salvar/ });

async function registrar(page: Page, valor: string, descricao: string) {
  await page.getByLabel('Valor').fill(valor);
  await page.getByLabel('Descrição').fill(descricao);
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
}
/** O elemento pode ser rolado até ficar inteiro à vista, sem nada por cima. */
async function livre(page: Page, nome: string) {
  const botao = page.getByRole('button', { name: nome, exact: true });
  await botao.focus();
  return botao.evaluate((b) => {
    const r = b.getBoundingClientRect();
    return [r.top + 1, r.bottom - 1].every((y) => b.contains(document.elementFromPoint(r.left + r.width / 2, y)));
  });
}

test('falha ao salvar: o aviso segue nas três telas; quando volta a funcionar, tudo é gravado', async ({ page }) => {
  await semear(page, meu());
  await abrir(page, '/lancamentos', { largura: 'celular' });
  await encher(page);
  await registrar(page, '12,34', 'Pão da falha');
  await expect(aviso(page)).toHaveText(AVISO);
  await expect(page.getByRole('button', { name: /^Editar Pão da falha/ })).toBeVisible();
  await expect(page.getByText(/Lançamento salvo/)).toHaveCount(0);
  for (const tela of ['Início', 'Ajustes', 'Lançamentos']) {
    await page.getByRole('link', { name: tela, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(aviso(page)).toBeInViewport();
  }
  await liberar(page);
  await page.getByRole('button', { name: 'Tentar de novo' }).press('Enter');
  await expect(aviso(page)).toHaveCount(0);
  await expect(page.locator('#conteudo')).toBeFocused();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Editar Pão da falha/ })).toBeVisible();
});

for (const largura of ['celular', 'notebook'] as const)
  for (const grande of [false, true])
    test(`o aviso não cobre "Salvar" nem a navegação: ${largura}${grande ? ', fonte a 200%' : ''}`, async ({ page }) => {
      if (grande) await fonte200(page);
      await semear(page, meu());
      await abrir(page, '/lancamentos', { largura });
      await encher(page);
      await registrar(page, '12,34', 'Pão');
      await expect(aviso(page)).toBeVisible();
      expect(await livre(page, 'Salvar')).toBe(true);
      expect(await livre(page, 'Tentar de novo')).toBe(true);
      const cobre = await page.evaluate(() => {
        const a = document.querySelector('[data-parte="aviso-gravacao"]')!.getBoundingClientRect();
        const n = document.querySelector('nav[aria-label="Principal"]')!.getBoundingClientRect();
        return a.bottom > n.top && a.top < n.bottom;
      });
      expect(cobre).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });

for (const tema of ['light', 'dark'] as const)
  test(`axe: aviso de falha (${tema})`, async ({ page }) => {
    await semear(page, meu());
    await abrir(page, '/lancamentos', { largura: 'celular', tema });
    await encher(page);
    await registrar(page, '12,34', 'Pão');
    await expect(aviso(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });
