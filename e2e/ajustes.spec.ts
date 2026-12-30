import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { abrir, AGORA, demoMetas, semear, type Estado, type Tema } from './apoio';

const ROTA = '/ajustes';
/** O exemplo com duas metas, como dados da pessoa: sem a faixa no topo. */
const semFaixa = (): Estado => ({ ...demoMetas(), demo: false });
const caixa = async (l: Locator) => (await l.boundingBox())!;
const secao = (page: Page, nome: string) => page.getByRole('region', { name: nome });
const contas = (page: Page) => secao(page, 'Contas fixas');
const NOMES = ['Saldo', 'Contas fixas', 'Metas de economia', 'Categorias', 'Cópia de segurança', 'Planilha (CSV)', 'Tema'];
async function semRolagem(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
async function fonte(page: Page, z: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 16 * z, fixed: 13 * z } });
}

for (const width of [1024, 1440])
  test(`${width}: duas colunas iguais na largura do Início, com 16px entre os cartões`, async ({ page }) => {
    await semear(page, semFaixa());
    await abrir(page, ROTA, { largura: { width, height: 900 } });
    const [saldo, fixas, metas, categorias, csv, tema] = await Promise.all(NOMES.map((n) => caixa(secao(page, n))));
    const util = Math.min(1200, width) - 64;
    for (const c of [saldo, fixas, metas, categorias, csv, tema]) expect(c.width).toBeCloseTo((util - 16) / 2, 0);
    expect(saldo.x).toBeCloseTo((width - util) / 2, 0);
    expect(categorias.x - (saldo.x + saldo.width)).toBeCloseTo(16, 0);
    expect(categorias.y).toBe(saldo.y);
    for (const [a, b] of [[saldo, fixas], [fixas, metas], [categorias, csv], [csv, tema]]) expect(b.y - (a.y + a.height)).toBeCloseTo(16, 0);
    // Exportar e Importar lado a lado; as três opções de Tema numa linha, com a primeira mais larga.
    expect((await caixa(page.getByText('Importar CSV', { exact: true }))).y).toBeCloseTo((await caixa(page.getByRole('button', { name: 'Exportar CSV' }))).y, 0);
    const opcoes = await Promise.all((await secao(page, 'Tema').locator('label').all()).map(caixa));
    expect(new Set(opcoes.map((o) => o.y)).size).toBe(1);
    expect(opcoes[0].width).toBeGreaterThan(opcoes[1].width);
    expect(opcoes[0].height).toBe(48);
  });

test('390: uma coluna com margem de 16px, na ordem de sempre', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'celular' });
  let fim = 0;
  for (const n of NOMES) {
    const c = await caixa(secao(page, n));
    expect([c.x, c.width]).toEqual([16, 358]);
    if (fim) expect(c.y - fim).toBeCloseTo(16, 0);
    fim = c.y + c.height;
  }
});

test('conta fixa: linha de 64px, ícone de 40px, editar de 48px, excluir na edição e Desfazer', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'celular' });
  const linha = contas(page).getByRole('listitem').filter({ hasText: 'Streaming' });
  expect((await caixa(linha)).height).toBeGreaterThanOrEqual(64);
  const icone = await caixa(linha.locator('span[aria-hidden]').first());
  expect([icone.width, icone.height]).toEqual([40, 40]);
  const editar = linha.getByRole('button', { name: 'Editar Streaming' });
  expect((await caixa(editar)).height).toBeGreaterThanOrEqual(48);
  const antes = await contas(page).getByRole('listitem').allInnerTexts();
  await editar.click();
  await contas(page).getByRole('button', { name: 'Excluir conta' }).click();
  await expect(linha).toHaveCount(0);
  await expect(page.getByText('"Streaming" excluída')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  expect((await contas(page).getByRole('listitem').allInnerTexts()).sort()).toEqual(antes.sort());
});

test('"Nova conta" pelo teclado: abre com foco, cancela, salva, e o foco volta ao botão', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'notebook' });
  const nova = contas(page).getByRole('button', { name: 'Nova conta' });
  await nova.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Descrição')).toBeFocused();
  const [valor, dia] = [await caixa(contas(page).getByLabel('Valor')), await caixa(page.getByLabel('Dia do vencimento'))];
  expect(dia.y).toBeCloseTo(valor.y, 0);
  expect(dia.x).toBeGreaterThan(valor.x + valor.width);
  const [adicionar, cancelar] = [contas(page).getByRole('button', { name: 'Adicionar conta' }), contas(page).getByRole('button', { name: 'Cancelar' })];
  expect((await caixa(cancelar)).x).toBeGreaterThan((await caixa(adicionar)).x + (await caixa(adicionar)).width);
  await cancelar.focus();
  await page.keyboard.press('Enter');
  await expect(nova).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.type('Internet');
  await page.keyboard.press('Tab');
  await page.keyboard.type('99,90');
  await page.keyboard.press('Tab');
  await page.keyboard.type('28');
  await page.keyboard.press('Enter');
  await expect(nova).toBeFocused();
  await expect(contas(page).getByRole('listitem').filter({ hasText: 'Internet' })).toContainText('dia 28');
});

test('os formulários surgem de 8px abaixo em 200ms, uma vez; a tela e o fechar não animam', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { feitas: { em: string; t: EffectTiming; q: Keyframe[] }[] };
    w.feitas = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = original.apply(this, args);
      const e = a.effect as KeyframeEffect;
      w.feitas.push({ em: this.getAttribute('aria-label') ?? this.tagName, t: e.getTiming(), q: e.getKeyframes() });
      return a;
    };
  });
  const feitas = () => page.evaluate(() => (window as unknown as { feitas: { em: string; t: EffectTiming; q: Keyframe[] }[] }).feitas);
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'notebook', movimento: true });
  expect(await feitas()).toEqual([]);
  for (const nome of ['Nova conta', 'Nova meta', 'Nova categoria']) {
    await page.getByRole('button', { name: nome }).click();
    const ultima = (await feitas()).at(-1)!;
    expect(ultima.em).toBe(nome);
    expect([ultima.t.duration, ultima.t.easing]).toEqual([200, 'cubic-bezier(0.22, 1, 0.36, 1)']);
    expect(ultima.q[0]).toMatchObject({ opacity: '0', transform: 'translateY(8px)' });
    if (nome !== 'Nova conta') await page.getByRole('form', { name: nome }).getByRole('button', { name: 'Cancelar' }).click();
  }
  // Com "Nova conta" ainda aberta, voltar de outra tela não repete.
  const nav = page.getByRole('navigation', { name: 'Principal' });
  await nav.getByRole('link', { name: 'Lançamentos' }).click();
  await nav.getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('form', { name: 'Nova conta' })).toBeVisible();
  expect((await feitas()).map((f) => f.em)).toEqual(['Nova conta', 'Nova meta', 'Nova categoria']);
});

for (const nome of ['Nova conta', 'Nova meta', 'Nova categoria'])
  test(`voltar a Ajustes com "${nome}" aberta não puxa o foco nem rola a página`, async ({ page }) => {
    await semear(page, semFaixa());
    await abrir(page, ROTA, { largura: 'celular' });
    await page.getByRole('button', { name: nome }).click();
    const form = page.getByRole('form', { name: nome });
    await expect(form.locator('input').first()).toBeFocused();
    await form.locator('input').first().fill('Internet');
    const nav = page.getByRole('navigation', { name: 'Principal' });
    await nav.getByRole('link', { name: 'Lançamentos' }).click();
    await nav.getByRole('link', { name: 'Ajustes' }).click();
    await expect(form.locator('input').first()).toHaveValue('Internet');
    await expect(form.locator('input').first()).not.toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

for (const width of [390, 1024])
  test(`${width}: nos três formulários novos, "Cancelar" fica ao lado de salvar; na edição, embaixo`, async ({ page }) => {
    await semear(page, semFaixa());
    await abrir(page, ROTA, { largura: { width, height: 900 } });
    for (const [nome, salvar] of [['Nova conta', 'Adicionar conta'], ['Nova meta', 'Salvar meta'], ['Nova categoria', 'Salvar categoria']]) {
      await page.getByRole('button', { name: nome }).click();
      const form = page.getByRole('form', { name: nome });
      const [s, c] = [await caixa(form.getByRole('button', { name: salvar })), await caixa(form.getByRole('button', { name: 'Cancelar' }))];
      expect(c.x).toBeGreaterThanOrEqual(s.x + s.width);
      expect(c.y + c.height / 2).toBeCloseTo(s.y + s.height / 2, 0);
      await form.getByRole('button', { name: 'Cancelar' }).click();
    }
    await page.getByRole('button', { name: /Editar.*Viagem/ }).click();
    const edicao = page.getByRole('form', { name: 'Editar Viagem' });
    const [s, c] = [await caixa(edicao.getByRole('button', { name: 'Salvar meta' })), await caixa(edicao.getByRole('button', { name: 'Cancelar' }))];
    expect(c.y).toBeGreaterThanOrEqual(s.y + s.height);
    await expect(edicao.getByRole('button', { name: 'Excluir meta' })).toBeVisible();
  });

test('com fonte a 200% em 2048px, as opções de Tema ficam dentro do cartão', async ({ page }) => {
  await fonte(page, 2);
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: { width: 2048, height: 1000 } });
  const cartao = await caixa(secao(page, 'Tema'));
  for (const o of await secao(page, 'Tema').locator('label').all()) {
    const c = await caixa(o);
    expect(c.x + c.width).toBeLessThanOrEqual(cartao.x + cartao.width - 48 + 1);
  }
});

test('movimento reduzido: o formulário aparece pronto', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: 'celular' });
  await page.getByRole('button', { name: 'Nova conta' }).click();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

for (const [nome, z] of [['360px', 1], ['360px com fonte a 200%', 2]] as const)
  test(`${nome}: saldo longo e negativo, conta longa e os três formulários abertos cabem`, async ({ page }) => {
    const estado = semFaixa();
    estado.lancamentos = [];
    estado.ajuste = { valor: -123_456_789, definidoEm: AGORA.toISOString() };
    estado.contas = [{ id: 'x', descricao: 'Supermercado'.repeat(7).slice(0, 80), valor: 1234567, diaVencimento: 28 }, ...estado.contas];
    if (z > 1) await fonte(page, z);
    await semear(page, estado);
    await abrir(page, ROTA, { largura: { width: 360, height: 740 } });
    await semRolagem(page);
    const saldo = secao(page, 'Saldo').locator('.saldo-destaque');
    await expect(saldo).toContainText('−R$ 1.234.567,89');
    expect(await saldo.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    const valor = await caixa(contas(page).locator('li .valor').first());
    expect(valor.height).toBeLessThan(30 * z);
    for (const n of ['Nova conta', 'Nova meta', 'Nova categoria']) await page.getByRole('button', { name: n }).click();
    await semRolagem(page);
    for (const n of NOMES) {
      const c = await caixa(secao(page, n));
      const vaza = await secao(page, n).evaluate((e) => [...e.querySelectorAll('button, input, label')].filter((x) => !x.closest('.sr-only') && !x.classList.contains('sr-only') && x.getBoundingClientRect().right > e.getBoundingClientRect().right).length);
      expect(vaza, n).toBe(0);
      expect(c.x + c.width).toBeLessThanOrEqual(360);
    }
  });

test('360px: toques de 44px ou mais em toda a tela, com os formulários abertos', async ({ page }) => {
  await semear(page, semFaixa());
  await abrir(page, ROTA, { largura: { width: 360, height: 740 } });
  for (const n of ['Nova conta', 'Nova meta', 'Nova categoria']) await page.getByRole('button', { name: n }).click();
  const pequenos = await page.locator('main').evaluate((m) =>
    [...m.querySelectorAll('button, a, label:has(input), label[for]:has(svg), div:has(> input:not([type=checkbox]))')]
      .filter((e) => e.getClientRects().length && !e.classList.contains('sr-only') && !e.querySelector(':scope > input[type=file]'))
      .map((e) => [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height), e.textContent])
      .filter(([w, h]) => Number(w) < 44 || Number(h) < 44));
  expect(pequenos).toEqual([]);
});

const CENAS: [string, (page: Page) => Promise<unknown>][] = [
  ['"Nova conta" aberta com erros', async (p) => { await contas(p).getByRole('button', { name: 'Nova conta' }).click(); await contas(p).getByRole('button', { name: 'Adicionar conta' }).click(); }],
  ['conta em edição', (p) => p.getByRole('button', { name: 'Editar Celular' }).click()],
  ['conta excluída, com o Desfazer', async (p) => { await p.getByRole('button', { name: 'Editar Celular' }).click(); await p.getByRole('button', { name: 'Excluir conta' }).click(); }],
  ['saldo com erro', (p) => p.getByRole('button', { name: 'Atualizar saldo' }).click()],
];
for (const [nome, preparar] of CENAS)
  for (const tema of ['light', 'dark'] as Tema[])
    test(`axe: ${nome} (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
      await semear(page, semFaixa());
      await abrir(page, ROTA, { largura: 'celular', tema });
      await preparar(page);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
