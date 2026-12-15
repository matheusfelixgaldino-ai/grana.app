import { expect, test, type Page } from '@playwright/test';
import { abrir, estadoDemo, semear } from './apoio';

/**
 * Rótulos da navegação com zoom. Dois mecanismos diferentes:
 * - zoom da página (Ctrl +): a janela "encolhe" em px CSS e a densidade sobe;
 * - tamanho de fonte do usuário (Chrome "Muito grande", zoom só de texto no Firefox): os rem crescem, e com
 *   eles os breakpoints (o trilho só entra em 64rem). Emulado pelo CDP Page.setFontSizes.
 * Em ambos, nenhum rótulo pode cortar, vazar da navegação ou quebrar em duas linhas.
 */

test.beforeEach(async ({ page }) => semear(page, estadoDemo()));

async function medirRotulos(page: Page) {
  return page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Principal"]')!;
    const n = nav.getBoundingClientRect();
    return [...nav.querySelectorAll('a')].map((a) => {
      const texto = [...a.childNodes].find((c) => c.nodeType === Node.TEXT_NODE && c.textContent!.trim())!;
      const r = document.createRange();
      r.selectNodeContents(texto);
      const linhas = new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size;
      const t = r.getBoundingClientRect();
      const l = a.getBoundingClientRect();
      return {
        rotulo: texto.textContent!.trim(),
        linhas,
        dentroDoLink: t.left >= l.left - 0.5 && t.right <= l.right + 0.5,
        dentroDaNav: t.left >= n.left - 0.5 && t.right <= n.right + 0.5,
      };
    });
  });
}

async function conferir(page: Page) {
  for (const m of await medirRotulos(page)) {
    expect.soft(m.linhas, `${m.rotulo}: uma linha só`).toBe(1);
    expect.soft(m.dentroDoLink, `${m.rotulo}: dentro do item`).toBe(true);
    expect.soft(m.dentroDaNav, `${m.rotulo}: dentro da navegação`).toBe(true);
  }
  const vazando = await page.evaluate(() =>
    [...document.querySelectorAll('main a, main button, main label, main input')]
      .filter((e) => e.clientHeight > 1 && e.scrollHeight > e.clientHeight + 1) // clientHeight 1 = sr-only
      .map((e) => (e as HTMLElement).innerText || e.getAttribute('aria-label') || e.tagName),
  );
  expect.soft(vazando, 'nenhum controle com texto vazando na vertical').toEqual([]);
  const rolagem = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect.soft(rolagem, 'sem rolagem horizontal').toBeLessThanOrEqual(0);
}

const ZOOMS = [1.25, 1.5, 2];

test.describe('zoom da página (Ctrl +)', () => {
  for (const janela of [1280, 1440, 1920, 2560])
    for (const z of ZOOMS)
      test(`janela ${janela}px a ${z * 100}%`, async ({ browser }) => {
        const contexto = await browser.newContext({
          viewport: { width: Math.floor(janela / z), height: Math.floor(900 / z) },
          deviceScaleFactor: z,
          locale: 'pt-BR',
          timezoneId: 'America/Sao_Paulo',
        });
        const page = await contexto.newPage();
        await semear(page, estadoDemo());
        await abrir(page, '/', { largura: { width: Math.floor(janela / z), height: Math.floor(900 / z) } });
        await conferir(page);
        await contexto.close();
      });
});

async function fonteDoUsuario(page: Page, z: number) {
  // Tamanho de fonte padrão do navegador (16px × z): escala os rem e os breakpoints em rem, como no Chrome.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * z), fixed: Math.round(13 * z) } });
}

test.describe('tamanho de fonte do usuário', () => {
  for (const rota of ['/', '/lancamentos', '/ajustes'])
    for (const largura of ['celular', 'notebook', 'desktop'] as const)
      for (const z of ZOOMS)
        test(`${rota} em ${largura} com fonte a ${z * 100}%`, async ({ page }) => {
          await fonteDoUsuario(page, z);
          await abrir(page, rota, { largura });
          expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(`${16 * z}px`);
          await conferir(page);
        });
});

test.describe('tamanho de fonte do usuário em janela larga (trilho e lateral com fonte grande)', () => {
  // 64rem e 90rem crescem com a fonte: a 150% o trilho entra em 1536px e a lateral em 2160px.
  const casos = [
    { janela: 1600, z: 1.25, nav: 'trilho' }, { janela: 2048, z: 1.5, nav: 'trilho' }, { janela: 2560, z: 2, nav: 'trilho' },
    { janela: 1920, z: 1.25, nav: 'lateral' }, { janela: 2304, z: 1.5, nav: 'lateral' }, { janela: 2880, z: 2, nav: 'lateral' },
  ] as const;
  for (const { janela, z, nav } of casos)
    test(`${nav} em ${janela}px com fonte a ${z * 100}%`, async ({ page }) => {
      await fonteDoUsuario(page, z);
      await abrir(page, '/lancamentos', { largura: { width: janela, height: 1000 } });
      const largura = await page.getByRole('navigation', { name: 'Principal' }).evaluate((n) => n.getBoundingClientRect().width);
      expect(largura).toBe((nav === 'trilho' ? 96 : 248) * z);
      await conferir(page);
    });
});
