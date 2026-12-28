import { expect, test, type Page } from '@playwright/test';
import { abrir, estadoDemo, LARGURAS, semear, TODAS } from './apoio';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Principal' });
const caixa = async (page: Page, loc: ReturnType<Page['locator']>) => (await loc.boundingBox())!;

test.beforeEach(async ({ page }) => semear(page, estadoDemo()));

for (const largura of ['celular', 'tablet'] as const)
  test(`${largura}: pílula flutuante a 12px da borda de baixo e 16px dos lados`, async ({ page }) => {
    await abrir(page, '/', { largura });
    const v = LARGURAS[largura];
    const b = await caixa(page, nav(page));
    expect(b.width).toBe(Math.min(v.width - 32, 560));
    expect(Math.abs(b.x + b.width / 2 - v.width / 2)).toBeLessThanOrEqual(1);
    expect(b.y + b.height).toBe(v.height - 12);
    for (const a of await nav(page).getByRole('link').all()) expect((await caixa(page, a)).height).toBe(54);
    // A marca e os botões de tema ficam numa linha de 44px no topo, que rola com a página.
    const marca = await caixa(page, page.getByText('grana', { exact: true }));
    const tema = await caixa(page, page.getByRole('group', { name: 'Tema' }));
    const main = await caixa(page, page.getByRole('main'));
    expect(tema.height).toBe(44);
    expect(main.y).toBe(tema.y + 44);
    expect(marca.x).toBe(main.x + 16);
    expect(tema.x + tema.width).toBe(main.x + main.width - 16);
    await page.evaluate(() => window.scrollTo(0, 100));
    expect((await caixa(page, page.getByRole('group', { name: 'Tema' }))).y).toBe(tema.y - 100);
  });

for (const largura of ['notebook', 'desktop'] as const)
  test(`${largura}: cabeçalho com a marca à esquerda e a pílula centralizada, acima do conteúdo`, async ({ page }) => {
    await abrir(page, '/', { largura });
    const v = LARGURAS[largura];
    const b = await caixa(page, nav(page));
    expect(Math.abs(b.x + b.width / 2 - v.width / 2)).toBeLessThanOrEqual(1);
    const marca = await caixa(page, page.getByText('grana', { exact: true }));
    expect(marca.x + marca.width).toBeLessThan(b.x);
    // O tema fica à direita, alinhado à borda do conteúdo e à altura da pílula.
    const tema = await caixa(page, page.getByRole('group', { name: 'Tema' }));
    expect(tema.x).toBeGreaterThan(b.x + b.width);
    expect(Math.abs(tema.x + tema.width - (v.width - marca.x))).toBeLessThanOrEqual(1);
    expect(Math.abs(tema.y + tema.height / 2 - (b.y + b.height / 2))).toBeLessThanOrEqual(1);
    const main = await caixa(page, page.getByRole('main'));
    expect(main.y).toBeGreaterThanOrEqual(b.y + b.height);
    // Sem trilho nem lateral, o conteúdo fica centrado na janela.
    expect(Math.abs(main.x + main.width / 2 - v.width / 2)).toBeLessThanOrEqual(1);
    for (const a of await nav(page).getByRole('link').all()) expect((await caixa(page, a)).height).toBeGreaterThanOrEqual(44);
    // O aviso de exemplo fica acima do cabeçalho.
    const aviso = await caixa(page, page.getByRole('complementary', { name: 'Modo demonstração' }));
    expect(aviso.y + aviso.height).toBeLessThanOrEqual(b.y);
  });

test('1023 ainda é pílula flutuante e 1024 já é cabeçalho', async ({ page }) => {
  await abrir(page, '/', { largura: { width: 1023, height: 800 } });
  const b = await caixa(page, nav(page));
  expect(b.y + b.height).toBe(800 - 12);
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect.poll(async () => (await caixa(page, nav(page))).y).toBeLessThan(200);
});

test('Lançamentos em 390 × 844: "Salvar" rola até ficar inteiro acima da pílula', async ({ page }) => {
  await abrir(page, '/lancamentos', { largura: 'celular' });
  const salvar = page.getByRole('button', { name: 'Salvar' });
  await salvar.evaluate((e) => e.scrollIntoView({ block: 'end' }));
  const s = await caixa(page, salvar);
  expect(s.y).toBeGreaterThanOrEqual(0);
  expect(s.y + s.height).toBeLessThanOrEqual((await caixa(page, nav(page))).y);
});

for (const largura of ['celular', 'notebook'] as const)
  test(`${largura}: o aviso de exemplo tem o mesmo respiro em cima e embaixo`, async ({ page }) => {
    await abrir(page, '/', { largura });
    const [cima, baixo] = await page.getByRole('complementary', { name: 'Modo demonstração' }).evaluate((e) => {
      const linha = (el: Element) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
      const faixa = e.getBoundingClientRect();
      return [linha(e.querySelector('p')!).top - faixa.top, faixa.bottom - linha(e.querySelector('button')!).bottom];
    });
    expect(Math.abs(cima - baixo)).toBeLessThanOrEqual(1);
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

test('celular deitado (844×390): pílula embaixo e fim do conteúdo acima dela', async ({ page }) => {
  await abrir(page, '/ajustes', { largura: { width: 844, height: 390 } });
  const b = await caixa(page, nav(page));
  expect(b.y + b.height).toBe(390 - 12);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const ultimo = page.getByRole('main').locator('button, a, input').last();
  const u = await caixa(page, ultimo);
  expect(u.y + u.height).toBeLessThanOrEqual(b.y);
  const [scroll, largo] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(scroll).toBeLessThanOrEqual(largo);
});
