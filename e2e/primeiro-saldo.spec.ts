import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { abrir, estadoDemo, semear, type Tema } from './apoio';

const caixa = async (l: Locator) => (await l.boundingBox())!;
const bloco = (page: Page) => page.locator('.bloco-principal');
const comecar = (page: Page) => page.getByRole('button', { name: 'Começar', exact: true });
const semRolagem = async (page: Page) => {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
};
/** A cor de um token, como o navegador a escreve. */
const token = (page: Page, nome: string) =>
  page.evaluate((n) => { const e = document.createElement('i'); e.style.color = `var(${n})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; }, nome);

test('390 x 844: "Começar" termina até 500px do topo, sem foco no campo ao abrir', async ({ page }) => {
  await abrir(page, '/', { largura: 'celular' });
  await page.evaluate(() => document.fonts.ready);
  const b = await caixa(comecar(page));
  expect(b.y + b.height).toBeLessThanOrEqual(500);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

for (const [width, largura] of [[390, 358], [1024, 608], [1440, 608]])
  test(`${width}: dois cartões centralizados a 16px um do outro, com o botão em largura total`, async ({ page }) => {
    await abrir(page, '/', { largura: { width, height: 844 } });
    const [a, b] = [await caixa(bloco(page)), await caixa(page.getByText('Quer ver como funciona antes?').locator('..'))];
    for (const c of [a, b]) expect([c.width, c.x + c.width / 2]).toEqual([largura, width / 2]);
    expect(b.y - (a.y + a.height)).toBeCloseTo(16, 0);
    expect((await caixa(comecar(page))).width).toBe(largura - 48);
    await expect(bloco(page)).toHaveCSS('border-radius', '26px');
  });

for (const tema of ['light', 'dark'] as Tema[])
  test(`cores do bloco no campo: vazio, preenchido, foco e erro (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
    await abrir(page, '/', { largura: 'celular', tema });
    const campo = page.getByLabel('Saldo atual');
    const alvo = campo.locator('xpath=ancestor::div[contains(@class,"@container")]');
    const [numero, suave, apertado, trilho] = await Promise.all(['--bloco-numero', '--bloco-texto-suave', '--bloco-apertado', '--bloco-trilho'].map((n) => token(page, n)));
    await expect(alvo).toHaveCSS('background-color', trilho);
    await expect(alvo).toHaveCSS('border-top-color', suave);
    expect(await campo.evaluate((e) => getComputedStyle(e, '::placeholder').color)).toBe(suave);
    await expect(campo).toHaveCSS('color', numero);
    await expect(campo).toHaveCSS('font-size', '40px');
    await campo.focus();
    await expect(alvo).toHaveCSS('outline-color', numero);
    await expect(alvo).toHaveCSS('outline-width', '3px');
    await expect(alvo).toHaveCSS('outline-style', 'solid');
    await comecar(page).click();
    await expect(alvo).toHaveCSS('border-top-color', apertado);
    const erro = page.getByText('Digite um valor, por exemplo 12,50');
    await expect(erro).toHaveCSS('color', apertado);
    await expect(campo).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });

test('com lançamentos e sem saldo: só o link, sem cartão', async ({ page }) => {
  await semear(page, { ...estadoDemo(), demo: false, ajuste: null });
  await abrir(page, '/', { largura: 'celular' });
  await expect(page.getByText('Quer ver como funciona antes?')).toHaveCount(0);
  await expect(page.locator('main > *')).toHaveCount(2);
  await expect(page.locator('main > a')).toHaveText('O que é o grana.app?');
});

test('a tela não anima nem segue o mouse; "Começar" traz a entrada do Início', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { n: number };
    w.n = 0;
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) { w.n++; return original.apply(this, args); };
  });
  const animadas = () => page.evaluate(() => (window as unknown as { n: number }).n);
  await abrir(page, '/', { largura: 'notebook', movimento: true });
  const b = await caixa(bloco(page));
  await page.mouse.move(b.x + 20, b.y + b.height - 20);
  expect(await bloco(page).evaluate((e) => [e.getAttribute('style') ?? '', getComputedStyle(e).getPropertyValue('--lx').trim()])).toEqual(['', '88%']);
  expect(await animadas()).toBe(0);
  await page.getByLabel('Saldo atual').fill('1000');
  await comecar(page).click();
  await expect(page.getByTestId('cartao-principal')).toBeVisible();
  expect(await animadas()).toBeGreaterThan(5);
});

for (const tema of ['light', 'dark'] as Tema[])
  test(`"Estou no negativo": no cartão roxo, com 48px, contraste e foco do bloco (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
    await abrir(page, '/', { largura: 'celular', tema });
    const marcar = page.getByRole('checkbox', { name: 'Estou no negativo' });
    const rotulo = page.locator('label', { has: marcar });
    expect((await caixa(rotulo)).height).toBeGreaterThanOrEqual(48);
    await expect(rotulo).toHaveCSS('color', await token(page, '--bloco-texto'));
    await page.getByLabel('Saldo atual').fill('50');
    await page.keyboard.press('Tab');
    await expect(marcar).toBeFocused();
    await expect(marcar).toHaveCSS('outline-color', await token(page, '--bloco-numero'));
    await page.keyboard.press('Space');
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    await comecar(page).click();
    await expect(page.getByText('Faltam 50 reais para fechar o mês')).toBeAttached();
    await expect(page.getByText(/^Seu saldo está no negativo\./)).toBeVisible();
  });

for (const [nome, z] of [['360px', 1], ['360px com fonte a 200%', 2]] as const)
  test(`${nome}: valor longo e erro cabem`, async ({ page }) => {
    if (z > 1) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.enable');
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
    }
    await abrir(page, '/', { largura: { width: 360, height: 740 } });
    await comecar(page).click();
    await semRolagem(page);
    const campo = page.getByLabel('Saldo atual');
    await campo.fill('1234567,89');
    await page.keyboard.press('Tab');
    await expect(campo).toHaveValue('1.234.567,89');
    // A 200%, o número para em 1rem e, se for longo, rola dentro do campo.
    if (z === 1) expect(await campo.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    await semRolagem(page);
    const dentro = await bloco(page).evaluate((e) => Math.max(...[...e.querySelectorAll('*')].map((x) => x.getBoundingClientRect().right)) - e.getBoundingClientRect().right);
    expect(dentro).toBeLessThanOrEqual(0);
  });
