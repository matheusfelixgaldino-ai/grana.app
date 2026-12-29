import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, coletarErros, estadoDemo, semear, type Largura } from './apoio';

const FUNDO = { claro: 'rgb(245, 243, 251)', escuro: 'rgb(15, 9, 24)' };
const fundo = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const botao = (page: Page, tema: 'claro' | 'escuro') => page.getByRole('button', { name: `Tema ${tema}` });
/** A cor que o navegador usa na barra: a primeira meta que serve. */
const barra = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].find((m) => !m.media || matchMedia(m.media).matches)?.content);
const escolher = (page: Page, tema: string) =>
  page.addInitScript((t) => {
    if (!sessionStorage.getItem('tema:semeado')) localStorage.setItem('grana:tema', t);
    sessionStorage.setItem('tema:semeado', '1');
  }, tema);

test.beforeEach(async ({ page }) => semear(page, estadoDemo()));

test('sem escolha, segue o aparelho e acompanha a mudança dele', async ({ page }) => {
  await abrir(page, '/', { largura: 'celular', tema: 'dark' });
  expect(await fundo(page)).toBe(FUNDO.escuro);
  await expect(botao(page, 'escuro')).toHaveAttribute('aria-pressed', 'true');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(botao(page, 'claro')).toHaveAttribute('aria-pressed', 'true');
  expect(await fundo(page)).toBe(FUNDO.claro);
  expect(await barra(page)).toBe('#F5F3FB');
  expect(await page.evaluate(() => localStorage.getItem('grana:tema'))).toBeNull();
});

for (const [aparelho, escolhido] of [['light', 'escuro'], ['dark', 'claro']] as const)
  for (const rota of ['/', '/lancamentos', '/ajustes', '/sobre', '/nao-existe'])
    test(`${rota}: "${escolhido}" escolhido com o aparelho em ${aparelho}, já na primeira pintura`, async ({ page }) => {
      const erros = coletarErros(page);
      await escolher(page, escolhido);
      // A cada quadro, desde o primeiro: o fundo da página e o do botão marcado.
      await page.addInitScript(() => {
        const vistos = ((window as unknown as { vistos: string[] }).vistos = [] as string[]);
        const olhar = () => {
          if (document.body) {
            const b = [...document.querySelectorAll('[data-botao-tema]')].map((e) => `${getComputedStyle(e).backgroundColor}/${e.getAttribute('aria-pressed')}`);
            const v = [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.documentElement).colorScheme, ...(b.length === 2 ? b : [])].join(' ');
            if (vistos.at(-1) !== v) vistos.push(v);
          }
          requestAnimationFrame(olhar);
        };
        requestAnimationFrame(olhar);
      });
      await abrir(page, rota, { largura: 'celular', tema: aparelho });
      await page.waitForTimeout(400);
      const vistos = await page.evaluate(() => (window as unknown as { vistos: string[] }).vistos);
      expect(new Set(vistos.map((v) => v.split(')')[0] + ')'))).toEqual(new Set([FUNDO[escolhido]]));
      expect(new Set(vistos.map((v) => v.split(') ')[1].split(' ')[0]))).toEqual(new Set([escolhido === 'escuro' ? 'dark' : 'light']));
      expect(new Set(vistos.filter((v) => v.includes('/')).map((v) => v.split(') ').slice(1).join(') '))).size).toBeLessThanOrEqual(1);
      expect(await barra(page)).toBe(escolhido === 'escuro' ? '#0F0918' : '#F5F3FB');
      expect(erros.filter((e) => !e.includes('404'))).toEqual([]);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });

test('a escolha do botão continua depois de recarregar e em outra rota, sem mexer em grana:v1', async ({ page }) => {
  await abrir(page, '/', { largura: 'notebook' });
  const antes = await page.evaluate(() => localStorage.getItem('grana:v1'));
  await botao(page, 'escuro').click();
  await expect.poll(() => fundo(page)).toBe(FUNDO.escuro);
  await page.reload();
  await expect(botao(page, 'escuro')).toHaveAttribute('aria-pressed', 'true');
  expect(await fundo(page)).toBe(FUNDO.escuro);
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('radio', { name: 'Escuro' })).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('grana:v1'))).toBe(antes);
  // Sair do exemplo apaga os dados, não o tema.
  await page.getByRole('button', { name: 'Começar com meus dados' }).click();
  await expect(page.getByRole('heading', { name: 'Quanto você tem hoje?' })).toBeVisible();
  expect(await fundo(page)).toBe(FUNDO.escuro);
});

test('Ajustes: "Tema" é a última seção, muda o cabeçalho na hora e volta a seguir o aparelho', async ({ page }) => {
  await abrir(page, '/ajustes', { largura: 'celular' });
  await expect(page.locator('main h2').last()).toHaveText('Tema');
  await page.getByRole('radio', { name: 'Escuro' }).check({ force: true });
  await expect(botao(page, 'escuro')).toHaveAttribute('aria-pressed', 'true');
  // Pelo teclado, como todo grupo de rádio.
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Igual ao aparelho' })).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('grana:tema'))).toBeNull();
  expect(await fundo(page)).toBe(FUNDO.claro);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => fundo(page)).toBe(FUNDO.escuro);
});

test('sem poder gravar, o botão funciona até fechar a página, sem erro', async ({ page }) => {
  const erros = coletarErros(page);
  await page.addInitScript(() => {
    const gravar = Storage.prototype.setItem;
    Storage.prototype.setItem = function (chave, valor) {
      if (chave === 'grana:tema') throw new DOMException('cheio', 'QuotaExceededError');
      gravar.call(this, chave, valor);
    };
  });
  await abrir(page, '/', { largura: 'celular' });
  await botao(page, 'escuro').click();
  expect(await fundo(page)).toBe(FUNDO.escuro);
  await page.getByRole('link', { name: 'Lançamentos', exact: true }).click();
  await expect(page).toHaveURL(/lancamentos/);
  expect(await fundo(page)).toBe(FUNDO.escuro);
  await page.reload();
  await expect.poll(() => fundo(page)).toBe(FUNDO.claro);
  expect(erros).toEqual([]);
});

test('armazenamento todo bloqueado: a página abre no tema do aparelho, sem exceção', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('negado', 'SecurityError'); } }));
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/sobre');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await fundo(page)).toBe(FUNDO.escuro);
  expect(erros).toEqual([]);
});

test('/sobre: as capturas e a faixa seguem o tema escolhido, não o do aparelho', async ({ page }) => {
  const pedidas: string[] = [];
  page.on('request', (r) => { if (/sobre%2F|sobre\/(inicio|mes|lancamentos)/.test(r.url())) pedidas.push(decodeURIComponent(r.url())); });
  await escolher(page, 'escuro');
  await abrir(page, '/sobre', { largura: 'celular' });
  const imagens = page.locator('.captura img:visible');
  await expect(imagens).toHaveCount(3);
  for (const i of await imagens.all()) {
    await i.scrollIntoViewIfNeeded();
    await expect(i).toHaveAttribute('src', /escuro/);
    await expect.poll(() => i.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
  }
  expect(pedidas.filter((u) => u.includes('claro'))).toEqual([]);
  expect(await page.locator('section.campo').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(74, 34, 196)');
});

for (const largura of ['celular', 'desktop'] as Largura[])
  test(`${largura}: botões de 44px, com foco visível, pelo teclado`, async ({ page }) => {
    await abrir(page, '/', { largura });
    for (const tema of ['claro', 'escuro'] as const) {
      const c = (await botao(page, tema).boundingBox())!;
      expect([c.width, c.height]).toEqual([44, 44]);
    }
    await page.getByRole('link', { name: 'Ajustes' }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(botao(page, 'escuro')).toBeFocused();
    await expect(botao(page, 'escuro')).toHaveCSS('outline-width', '3px');
    await expect(botao(page, 'escuro')).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Enter');
    await expect(botao(page, 'escuro')).toHaveAttribute('aria-pressed', 'true');
  });

test.describe('transição em círculo', () => {
  const doCirculo = (page: Page) =>
    page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).pseudoElement === '::view-transition-new(root)').map((a) => a.effect!.getTiming()));

  test('abre do centro do botão em 550ms', async ({ page }) => {
    await abrir(page, '/', { largura: 'celular', movimento: true });
    const b = (await botao(page, 'escuro').boundingBox())!;
    await botao(page, 'escuro').click();
    await expect.poll(async () => (await doCirculo(page)).length).toBe(1);
    const [t] = await doCirculo(page);
    expect([t.duration, t.easing]).toEqual([550, 'cubic-bezier(0.65, 0, 0.35, 1)']);
    const quadros = await page.evaluate(() =>
      (document.getAnimations().find((a) => (a.effect as KeyframeEffect).pseudoElement === '::view-transition-new(root)')!.effect as KeyframeEffect).getKeyframes().map((k) => k.clipPath as string));
    expect(quadros[0]).toBe(`circle(0px at ${b.x + 22}px ${b.y + 22}px)`);
    await expect.poll(() => doCirculo(page)).toEqual([]);
    expect(await fundo(page)).toBe(FUNDO.escuro);
  });

  test('tocar de novo no meio funciona e termina no último tema', async ({ page }) => {
    const erros = coletarErros(page);
    await abrir(page, '/', { largura: 'celular', movimento: true });
    const centro = async (t: 'claro' | 'escuro') => { const b = (await botao(page, t).boundingBox())!; return [b.x + 22, b.y + 22] as const; };
    const [sol, lua] = [await centro('claro'), await centro('escuro')];
    await page.mouse.click(...lua);
    await page.waitForTimeout(150);
    await page.mouse.click(...sol);
    await expect(botao(page, 'claro')).toHaveAttribute('aria-pressed', 'true');
    for (const p of [lua, sol, lua, sol, lua]) await page.mouse.click(...p);
    await expect(botao(page, 'escuro')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => doCirculo(page)).toEqual([]);
    expect(await fundo(page)).toBe(FUNDO.escuro);
    expect(await page.evaluate(() => localStorage.getItem('grana:tema'))).toBe('escuro');
    expect(erros).toEqual([]);
  });

  test('um link tocado no meio do círculo abre na primeira vez', async ({ page }) => {
    await abrir(page, '/', { largura: 'celular', movimento: true });
    const b = (await page.getByRole('link', { name: 'Ajustes', exact: true }).boundingBox())!;
    await botao(page, 'escuro').click();
    await expect.poll(async () => (await doCirculo(page)).length).toBe(1);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await expect(page).toHaveURL(/ajustes/);
    expect(await fundo(page)).toBe(FUNDO.escuro);
  });

  test('com movimento reduzido ou sem suporte, troca na hora', async ({ page }) => {
    await abrir(page, '/', { largura: 'celular' });
    await botao(page, 'escuro').click();
    expect(await doCirculo(page)).toEqual([]);
    expect(await fundo(page)).toBe(FUNDO.escuro);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => { (document as unknown as Record<string, unknown>).startViewTransition = undefined; });
    await botao(page, 'claro').click();
    expect(await fundo(page)).toBe(FUNDO.claro);
  });
});

test('tema escolhido em outra aba com /sobre aberta: vale ao entrar no app', async ({ page, context }) => {
  await abrir(page, '/sobre', { largura: 'desktop' });
  const outra = await context.newPage();
  await abrir(outra, '/', { largura: 'desktop' });
  await botao(outra, 'escuro').click();
  await page.locator('a[href^="/?"], a[href="/"]').first().click();
  await expect(botao(page, 'escuro')).toHaveAttribute('aria-pressed', 'true');
  expect(await fundo(page)).toBe(FUNDO.escuro);
});
