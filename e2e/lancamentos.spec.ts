import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { abrir, AGORA, estadoDemo, semear, type Estado, type Tema } from './apoio';

const ROTA = '/lancamentos';
/** O exemplo como dados da pessoa: sem a faixa no topo. */
const semFaixa = (): Estado => ({ ...estadoDemo(), demo: false });
const caixa = async (l: Locator) => (await l.boundingBox())!;
const salvar = (page: Page) => page.getByRole('button', { name: 'Salvar' });
const historico = (page: Page) => page.getByRole('region', { name: 'Histórico' });
const nav = (page: Page) => page.getByRole('navigation', { name: 'Principal' });
const linhas = (page: Page) => historico(page).getByRole('listitem');
async function semRolagem(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
async function fonte(page: Page, z: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 16 * z, fixed: 13 * z } });
}

test('390 x 844: "Salvar" inteiro acima da navegação, sem rolar', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'celular' });
  const b = await caixa(salvar(page));
  expect(b.y + b.height).toBeLessThanOrEqual((await caixa(nav(page))).y);
  expect(await page.evaluate(() => [scrollY, document.activeElement === document.body])).toEqual([0, true]);
});

test.describe('formulário que acompanha a rolagem', () => {
  const topo = async (page: Page) => {
    await page.evaluate(() => window.scrollTo(0, 600));
    return (await caixa(page.locator('main form'))).y;
  };
  test('1440 x 900: fica a 24px do topo', async ({ page }) => {
    await semear(page, semFaixa());
    await abrir(page, ROTA, { largura: 'desktop' });
    expect(await topo(page)).toBeCloseTo(24, 0);
    const b = await caixa(salvar(page));
    expect(b.y + b.height).toBeLessThanOrEqual(900);
  });
  test('1024 x 600: não cabe, então rola junto; se passar a caber, volta a acompanhar', async ({ page }) => {
    await semear(page, semFaixa());
    await abrir(page, ROTA, { largura: { width: 1024, height: 600 } });
    const form = page.locator('main form');
    expect((await caixa(form)).height + 24).toBeGreaterThan(600);
    expect(await topo(page)).toBeLessThan(0);
    // Entrada não tem categorias: o formulário encolhe e cabe.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('radio', { name: 'Entrada' }).check({ force: true });
    await expect(form).toHaveCSS('position', 'sticky');
    expect(await topo(page)).toBeCloseTo(24, 0);
  });

  for (const [caso, altura] of [['Entrada para Gasto', 650], ['erro no valor', 705]] as const)
    test(`${caso} com a página rolada: deixa de caber e não sai do lugar na tela`, async ({ page }) => {
      await semear(page, semFaixa());
      await abrir(page, ROTA, { largura: { width: 1366, height: altura } });
      const form = page.locator('main form');
      if (caso === 'Entrada para Gasto') await page.getByRole('radio', { name: 'Entrada' }).check({ force: true });
      await expect(form).toHaveCSS('position', 'sticky');
      await page.evaluate(() => window.scrollTo(0, 600));
      await expect.poll(async () => (await caixa(form)).y).toBeCloseTo(24, 0);
      if (caso === 'Entrada para Gasto') await page.getByText('Gasto', { exact: true }).first().click();
      else await page.getByRole('button', { name: 'Salvar' }).click();
      await expect(form).not.toHaveCSS('position', 'sticky');
      expect((await caixa(form)).y).toBeCloseTo(24, 0);
      await expect(page.getByLabel('Valor')).toBeInViewport();
      if (caso === 'erro no valor') await expect(page.getByText('Digite um valor, por exemplo 12,50')).toBeInViewport();
    });
});

test('Tipo: duas metades de 48px, setas trocam e a marca desliza até a escolhida', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'celular' });
  const opcoes = page.locator('fieldset label');
  const marca = page.locator('[data-parte="marca"]');
  for (const [i, nome] of ['Gasto', 'Entrada'].entries()) {
    await page.getByRole('radio', { name: nome }).focus();
    if (i) {
      await page.getByRole('radio', { name: 'Gasto' }).focus();
      await page.keyboard.press('ArrowRight');
    }
    await expect(page.getByRole('radio', { name: nome })).toBeChecked();
    const [o, m] = [await caixa(opcoes.nth(i)), await caixa(marca)];
    expect(o.height).toBe(48);
    for (const k of ['x', 'y', 'width', 'height'] as const) expect(m[k]).toBeCloseTo(o[k], 0);
  }
  await expect(opcoes.nth(1)).toHaveCSS('outline-width', '3px');
});

test('voltar à tela em outro dia: a data acompanha, e o aviso conta a partir do novo hoje', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'notebook' });
  await nav(page).getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00-03:00'));
  await nav(page).getByRole('link', { name: 'Lançamentos' }).click();
  await expect(page.getByLabel('Data')).toHaveValue('2026-12-16');
  await page.getByLabel('Data').fill('2026-12-15');
  await page.getByLabel('Valor').fill('10');
  await salvar(page).click();
  await expect(page.getByText(/^Lançamento salvo em 15\/12\. Você pode gastar hoje/)).toBeVisible();
});

test.describe('Valor em destaque', () => {
  test('a caixa inteira leva ao campo e o valor longo cabe em 360px', async ({ page }) => {
    await semear(page, semFaixa());
    await abrir(page, ROTA, { largura: { width: 360, height: 740 } });
    const campo = page.getByLabel('Valor');
    expect(await campo.evaluate((e) => [getComputedStyle(e).fontSize, (e as HTMLInputElement).inputMode])).toEqual(['40px', 'decimal']);
    await page.getByText('R$', { exact: true }).click();
    await expect(campo).toBeFocused();
    const altura = () => campo.evaluate((e) => e.closest('div.\\@container')!.getBoundingClientRect().height);
    const antes = await altura();
    expect(antes).toBeGreaterThanOrEqual(84);
    for (const [digitado, formatado] of [['12,5', '12,50'], ['1234567,89', '1.234.567,89']]) {
      await campo.fill(digitado);
      await page.getByLabel('Descrição').focus();
      await expect(campo).toHaveValue(formatado);
      expect(await campo.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
      expect(await altura()).toBe(antes);
    }
    await semRolagem(page);
  });
});

test('Data: rótulo e campo na mesma linha; com fonte a 200%, o campo desce', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'celular' });
  const [rotulo, campo] = [page.getByText('Data', { exact: true }), page.getByLabel('Data')];
  const meio = async (l: Locator) => { const c = await caixa(l); return c.y + c.height / 2; };
  expect(Math.abs((await meio(rotulo)) - (await meio(campo)))).toBeLessThanOrEqual(2);
  await fonte(page, 2);
  await expect.poll(async () => (await caixa(campo)).y - (await caixa(rotulo)).y).toBeGreaterThan(30);
  await semRolagem(page);
});

test('salvar: aviso com ícone, e só a linha nova chega da esquerda; voltar à tela não repete', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { chegadas: unknown[] };
    w.chegadas = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = original.apply(this, args);
      if ((this as HTMLElement).dataset.parte === 'registro')
        w.chegadas.push([(this as HTMLElement).innerText.split('\n')[0], a.effect!.getTiming().duration, (a.effect as KeyframeEffect).getKeyframes()[0].transform]);
      return a;
    };
  });
  const chegadas = () => page.evaluate(() => (window as unknown as { chegadas: unknown[] }).chegadas);
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'desktop', movimento: true });
  await expect(linhas(page).first()).toBeVisible();
  expect(await chegadas()).toEqual([]);
  await page.getByLabel('Valor').fill('5');
  await page.getByLabel('Descrição').fill('Pão');
  await salvar(page).click();
  const aviso = page.getByText('Lançamento salvo');
  await expect(aviso).toHaveCSS('opacity', '1');
  await expect(aviso.locator('svg')).toBeVisible();
  await expect(linhas(page).first()).toContainText('Pão');
  expect(await chegadas()).toEqual([['Pão', 500, 'translateX(-16px)']]);
  await nav(page).getByRole('link', { name: 'Ajustes' }).click();
  await nav(page).getByRole('link', { name: 'Lançamentos' }).click();
  await expect(linhas(page).first()).toContainText('Pão');
  await page.waitForTimeout(200);
  expect(await chegadas()).toHaveLength(1);
});

test('com movimento reduzido, nada desliza', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'celular' });
  await page.getByText('Entrada', { exact: true }).first().click();
  await page.getByLabel('Valor').fill('5');
  await salvar(page).click();
  const movendo = await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).getKeyframes().some((q) => 'transform' in q || 'translate' in q)).length);
  expect(movendo).toBe(0);
  await expect(page.locator('[data-parte="marca"]')).toHaveCSS('transition-property', 'none');
});

test('remover pelo ícone de 48px e desfazer devolve a linha ao lugar', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: { width: 360, height: 740 } });
  const antes = await linhas(page).allInnerTexts();
  const remover = historico(page).getByRole('button', { name: /^Remover / });
  expect(await remover.count()).toBe(antes.length);
  for (const b of (await remover.all()).slice(0, 5)) expect(await caixa(b)).toMatchObject({ width: 48, height: 48 });
  for (const l of (await linhas(page).all()).slice(0, 5)) expect((await caixa(l)).height).toBeGreaterThanOrEqual(64);
  await remover.nth(1).click();
  await expect(linhas(page).nth(1)).not.toHaveText(antes[1]);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  expect(await linhas(page).allInnerTexts()).toEqual(antes);
  await semRolagem(page);
});

test('"Mostrar mais antigos" pelo teclado: foco visível no primeiro item novo, sem repetir', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'celular' });
  const n = await linhas(page).count();
  expect(n).toBeGreaterThanOrEqual(20);
  await page.getByRole('button', { name: 'Mostrar mais antigos' }).focus();
  await page.keyboard.press('Enter');
  const primeiro = linhas(page).nth(n);
  await expect(primeiro).toBeFocused();
  await expect(primeiro).toHaveCSS('outline-style', 'solid');
  const c = await caixa(primeiro);
  expect(c.y).toBeGreaterThanOrEqual(0);
  expect(c.y + c.height).toBeLessThanOrEqual((await caixa(nav(page))).y);
  const ids = await linhas(page).evaluateAll((ls) => ls.map((l) => (l as HTMLElement).dataset.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test('filtrado: orçamento em cima, histórico embaixo com o filtro sob o título', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, `${ROTA}?categoria=comida`, { largura: 'notebook' });
  const ordem = await Promise.all([
    page.getByRole('region', { name: 'Comida em dezembro' }), page.getByRole('heading', { name: 'Histórico' }),
    page.getByText('Gastos em Comida, de todos os meses'), page.getByRole('link', { name: 'Ver todos os lançamentos' }), linhas(page).first(),
  ].map(async (l) => (await caixa(l)).y));
  expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
});

for (const [nome, z] of [['360px', 1], ['360px com fonte a 200%', 2]] as const)
  test(`${nome}: descrição longa e valor alto cabem`, async ({ page }) => {
    const demo = semFaixa();
    demo.lancamentos = [
      { id: 'x', tipo: 'gasto', valor: 1234567, data: '2026-12-15', descricao: 'Supermercado'.repeat(7).slice(0, 80), criadoEm: AGORA.toISOString() },
      ...demo.lancamentos,
    ];
    if (z > 1) await fonte(page, z);
    await semear(page, demo);
    await abrir(page, ROTA, { largura: { width: 360, height: 740 } });
    await semRolagem(page);
    const linha = linhas(page).first();
    const [l, valor, cartao] = [await caixa(linha), await caixa(linha.locator('.valor')), await caixa(historico(page))];
    expect(valor.height).toBeLessThan(30 * z);
    expect(valor.x + valor.width).toBeLessThanOrEqual(l.x + l.width);
    expect(l.x + l.width).toBeLessThanOrEqual(cartao.x + cartao.width);
  });

const CENAS: [string, string, () => Estado, (page: Page) => Promise<unknown>][] = [
  ['erro no valor', ROTA, semFaixa, (p) => salvar(p).click()],
  ['Entrada e aviso de salvo', ROTA, semFaixa, async (p) => { await p.getByText('Entrada', { exact: true }).first().click(); await p.getByLabel('Valor').fill('1234567,89'); await salvar(p).click(); }],
  ['vazio', ROTA, () => ({ ...semFaixa(), lancamentos: [] }), async () => {}],
  ['mais antigos à mostra', ROTA, semFaixa, (p) => p.getByRole('button', { name: 'Mostrar mais antigos' }).click()],
];
for (const [nome, rota, estado, preparar] of CENAS)
  for (const tema of ['light', 'dark'] as Tema[])
    test(`axe: ${nome} (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
      await semear(page, estado());
      await abrir(page, rota, { largura: 'celular', tema });
      await preparar(page);
      await page.waitForTimeout(250);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
