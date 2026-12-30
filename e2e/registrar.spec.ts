import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, estadoDemo, semear, type Tema } from './apoio';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Principal' });
const valor = (page: Page) => page.getByLabel('Valor');
const salvar = (page: Page) => page.getByRole('button', { name: 'Salvar' });
const semear390 = (page: Page, demo = false) => semear(page, { ...estadoDemo(), demo });

test('"Registrar gasto" foca o Valor em toda visita; o menu não', async ({ page }) => {
  await semear390(page);
  await abrir(page, '/', { largura: 'celular' });
  for (let visita = 0; visita < 3; visita++) {
    await page.getByRole('link', { name: 'Registrar gasto' }).click();
    await expect(valor(page)).toBeFocused();
    await expect(valor(page)).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await nav(page).getByRole('link', { name: 'Início' }).click();
    await nav(page).getByRole('link', { name: 'Lançamentos' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Lançamentos' })).toBeVisible();
    await page.waitForTimeout(150);
    await expect(valor(page)).not.toBeFocused();
    await nav(page).getByRole('link', { name: 'Início' }).click();
  }
});

test('voltar do navegador e recarregar não puxam o foco de novo', async ({ page }) => {
  await semear390(page);
  await abrir(page, '/', { largura: 'celular' });
  await page.getByRole('link', { name: 'Registrar gasto' }).click();
  await expect(valor(page)).toBeFocused();
  await nav(page).getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Lançamentos' })).toBeVisible();
  await page.waitForTimeout(150);
  await expect(valor(page)).not.toBeFocused();
  await page.reload();
  await expect(valor(page)).toBeVisible();
  await expect(valor(page)).not.toBeFocused();
});

for (const demo of [false, true])
  test(`390 x 844, ${demo ? 'com' : 'sem'} a faixa de exemplo: categorias e "Salvar" inteiros acima da pílula, sem rolar`, async ({ page }) => {
    await semear390(page, demo);
    await abrir(page, '/lancamentos', { largura: 'celular' });
    await page.evaluate(() => document.fonts.ready);
    const pilula = (await nav(page).boundingBox())!;
    for (const l of [salvar(page), page.getByLabel('Data'), ...(await page.getByRole('radiogroup', { name: 'Categoria' }).locator('label').all())]) {
      const c = (await l.boundingBox())!;
      expect(c.y + c.height).toBeLessThanOrEqual(pilula.y);
    }
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

test('pelo teclado e ao rolar, nada cobre os campos', async ({ page }) => {
  await semear390(page, true);
  await abrir(page, '/lancamentos', { largura: { width: 390, height: 600 } });
  await valor(page).focus();
  for (let i = 0; i < 6; i++) {
    const topo = await page.evaluate(() => {
      const e = document.activeElement!;
      const alvo = e.closest('label') ?? e;
      const c = alvo.getBoundingClientRect();
      const noMeio = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2)!;
      return alvo.contains(noMeio) || noMeio.contains(alvo);
    });
    expect(topo).toBe(true);
    await page.keyboard.press('Tab');
  }
});

for (const demo of [false, true])
  test(`depois de salvar, o aviso fica à vista ${demo ? 'com' : 'sem'} a faixa e mostra o número do Início`, async ({ page }) => {
    await semear390(page, demo);
    await abrir(page, '/', { largura: 'celular' });
    await page.getByRole('link', { name: 'Registrar gasto' }).click();
    await expect(valor(page)).toBeFocused();
    await page.keyboard.type('2,50');
    await salvar(page).click();
    const aviso = page.getByText(/^Lançamento salvo\. Ainda dá para gastar hoje R\$/);
    await expect(aviso).toBeVisible();
    const [a, pilula] = [(await aviso.boundingBox())!, (await nav(page).boundingBox())!];
    expect(a.y + a.height).toBeLessThanOrEqual(pilula.y);
    const numero = (await aviso.innerText()).match(/R\$\s([\d.,]*\d)/)![1];
    await nav(page).getByRole('link', { name: 'Início' }).click();
    await expect(page.getByTestId('numero-valor')).toHaveText(`R$${numero}`);
  });

for (const tema of ['light', 'dark'] as Tema[])
  test(`axe: aviso com o número (${tema})`, async ({ page }) => {
    await semear390(page);
    await abrir(page, '/lancamentos', { largura: 'celular', tema });
    await valor(page).fill('10');
    await salvar(page).click();
    await page.waitForTimeout(250);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });

test('360px com fonte a 200%: o aviso e a linha de Data e Salvar cabem', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  await semear390(page);
  await abrir(page, '/lancamentos', { largura: { width: 360, height: 740 } });
  await valor(page).fill('10');
  await salvar(page).click();
  await expect(page.getByText(/^Lançamento salvo\./)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const form = (await page.locator('main form').boundingBox())!;
  for (const l of [salvar(page), page.getByLabel('Data')]) {
    const c = (await l.boundingBox())!;
    expect(c.x + c.width).toBeLessThanOrEqual(form.x + form.width);
  }
});

test('ano com 5 dígitos, digitado: erro no campo Data, com o foco nele, e nada é salvo; corrigido, salva', async ({ page }) => {
  await semear(page, { ...estadoDemo(), demo: false });
  await abrir(page, '/lancamentos', { largura: 'celular' });
  const antes = await page.evaluate(() => localStorage.getItem('grana:v1'));
  await page.getByLabel('Valor').fill('5,00');
  await page.getByLabel('Descrição').fill('Ano errado');
  await page.getByLabel('Data').fill('20266-12-15');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByLabel('Data')).toBeFocused();
  await expect(page.getByLabel('Data')).toHaveAccessibleDescription('Confira o ano da data');
  await expect(page.getByText('Confira o ano da data')).toBeInViewport();
  expect(await page.evaluate(() => localStorage.getItem('grana:v1'))).toBe(antes);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByLabel('Data').fill('2026-12-15');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Editar Ano errado/ })).toBeVisible();
});
