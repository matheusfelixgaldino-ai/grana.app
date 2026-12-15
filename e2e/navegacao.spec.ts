import { expect, test, type Page } from '@playwright/test';
import { abrir, estadoDemo, LARGURAS, semear, TODAS } from './apoio';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Principal' });
const caixa = async (page: Page, loc: ReturnType<Page['locator']>) => (await loc.boundingBox())!;

test.beforeEach(async ({ page }) => semear(page, estadoDemo()));

for (const largura of ['celular', 'tablet'] as const)
  test(`${largura}: barra inferior`, async ({ page }) => {
    await abrir(page, '/', { largura });
    const v = LARGURAS[largura];
    const b = await caixa(page, nav(page));
    expect(b.x).toBe(0);
    expect(b.width).toBe(v.width);
    expect(Math.abs(b.y + b.height - v.height)).toBeLessThanOrEqual(1);
    expect(b.height).toBeGreaterThanOrEqual(64);
    expect(b.height).toBeLessThanOrEqual(80);
  });

test('notebook (1024): trilho lateral de 96px (6rem)', async ({ page }) => {
  await abrir(page, '/', { largura: 'notebook' });
  const b = await caixa(page, nav(page));
  expect(b).toMatchObject({ x: 0, y: 0, width: 96, height: LARGURAS.notebook.height });
  expect((await caixa(page, page.getByRole('main'))).x).toBeGreaterThanOrEqual(96);
  await expect(nav(page).getByText('Lançamentos')).toBeVisible();
  await expect(nav(page).getByText('grana')).toBeHidden();
});

test('1280: ainda é trilho (xl do projeto é 1440, não o padrão 1280 do Tailwind)', async ({ page }) => {
  await abrir(page, '/', { largura: { width: 1280, height: 800 } });
  expect((await caixa(page, nav(page))).width).toBe(96);
});

test('1439 é trilho e 1440 já é lateral', async ({ page }) => {
  await abrir(page, '/', { largura: { width: 1439, height: 900 } });
  expect((await caixa(page, nav(page))).width).toBe(96);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(async () => (await caixa(page, nav(page))).width).toBe(248);
});

test('desktop (1440): lateral de 248px com a marca', async ({ page }) => {
  await abrir(page, '/', { largura: 'desktop' });
  const b = await caixa(page, nav(page));
  expect(b).toMatchObject({ x: 0, y: 0, width: 248, height: LARGURAS.desktop.height });
  await expect(nav(page).getByText('grana')).toBeVisible();
  expect((await caixa(page, page.getByRole('main'))).x).toBeGreaterThanOrEqual(248);
});

for (const largura of TODAS) {
  test(`${largura}: uma navegação só e destino ativo`, async ({ page }) => {
    await abrir(page, '/', { largura });
    await expect(page.getByRole('navigation')).toHaveCount(1);
    await nav(page).getByRole('link', { name: 'Lançamentos' }).click();
    await expect(page).toHaveURL(/\/lancamentos$/);
    await expect(nav(page).getByRole('link', { name: 'Lançamentos' })).toHaveAttribute('aria-current', 'page');
    await expect(nav(page).getByRole('link', { name: 'Início' })).not.toHaveAttribute('aria-current');
  });

  test(`${largura}: sem rolagem horizontal`, async ({ page }) => {
    for (const rota of ['/', '/lancamentos', '/ajustes']) {
      await abrir(page, rota, { largura });
      const [scroll, largo] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(scroll, rota).toBeLessThanOrEqual(largo);
    }
  });

  test(`${largura}: link de pular é o primeiro Tab e leva ao conteúdo`, async ({ page }) => {
    await abrir(page, '/', { largura });
    await page.keyboard.press('Tab');
    const pular = page.getByRole('link', { name: 'Pular para o conteúdo' });
    await expect(pular).toBeFocused();
    await expect(pular).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('conteudo');
  });
}

test('celular deitado (844×390): barra inferior e fim do conteúdo acima dela', async ({ page }) => {
  await abrir(page, '/ajustes', { largura: { width: 844, height: 390 } });
  const b = await caixa(page, nav(page));
  expect(Math.abs(b.y + b.height - 390)).toBeLessThanOrEqual(1);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const ultimo = page.getByRole('main').locator('button, a, input').last();
  const u = await caixa(page, ultimo);
  expect(u.y + u.height).toBeLessThanOrEqual(b.y);
  const [scroll, largo] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(scroll).toBeLessThanOrEqual(largo);
});
