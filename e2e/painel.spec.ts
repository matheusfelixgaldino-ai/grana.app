import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, AGORA, demoRegua, demoSaldoNegativo, demoSemMes, demoTresDias, estadoDemo, semear } from './apoio';

/** Painel "Seu mês, dia a dia" e barras de "Onde mais foi este mês". Hoje é 15/12. */
const controle = (page: Page) => page.getByRole('slider', { name: 'Dia do mês' });
const dia = (page: Page) => controle(page).getAttribute('aria-valuenow').then(Number);
const leitura = (page: Page) => page.getByTestId('leitura-do-dia');
const parte = (page: Page, nome: string) => page.locator(`[data-parte="${nome}"]`);
const caixa = async (loc: ReturnType<Page['locator']>) => (await loc.boundingBox())!;
/** Meio da coluna de um dia, em px da janela. */
async function meioDoDia(page: Page, d: number) {
  const c = await caixa(page.locator(`[data-coluna="${d}"]`));
  return c.x + c.width / 2;
}

test.describe('mouse', () => {
  test.beforeEach(async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura: 'notebook' });
    await controle(page).scrollIntoViewIfNeeded();
  });

  test('escolhe o dia mais próximo em toda a altura e volta para hoje ao sair', async ({ page }) => {
    const c = await caixa(controle(page));
    const [x, x4] = [await meioDoDia(page, 10), await meioDoDia(page, 7)];
    for (const y of [c.y + 3, c.y + c.height / 2, c.y + c.height - 3]) {
      await page.mouse.move(x, y);
      expect(await dia(page)).toBe(10);
    }
    await page.mouse.move(x4, c.y + 50);
    await expect(leitura(page)).toContainText('07/12');
    // Além de hoje e antes do começo não há dados: fica na ponta.
    await page.mouse.move(c.x + c.width - 2, c.y + 50);
    expect(await dia(page)).toBe(15);
    await page.mouse.move(c.x + 2, c.y + 50);
    expect(await dia(page)).toBe(1);
    await page.mouse.move(c.x + c.width / 2, c.y - 60);
    expect(await dia(page)).toBe(15);
    await expect(leitura(page)).toContainText('Hoje');
  });

  test('trocar de dia não muda a altura do cartão', async ({ page }) => {
    const painel = page.getByRole('region', { name: 'Seu mês, dia a dia' });
    const antes = (await caixa(painel)).height;
    await controle(page).focus();
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('ArrowLeft');
      expect((await caixa(painel)).height).toBe(antes);
    }
  });
});

for (const width of [360, 390])
  test(`${width}px: com valores de R$ 12.345,67, trocar de dia não muda a altura do cartão`, async ({ page }) => {
    const demo = estadoDemo();
    await semear(page, {
      ...demo,
      ajuste: { ...demo.ajuste!, valor: demo.ajuste!.valor + 2_200_000 },
      lancamentos: demo.lancamentos.map((l) => (l.data === '2026-12-13' ? { ...l, valor: 1_234_567, descricao: 'Presente de aniversário para a família inteira' } : l)),
    });
    await abrir(page, '/', { largura: { width, height: 844 } });
    const painel = page.getByRole('region', { name: 'Seu mês, dia a dia' });
    const antes = (await caixa(painel)).height;
    await controle(page).focus();
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('ArrowLeft');
      if (i === 1) await expect(leitura(page)).toContainText('12.345,67');
      expect((await caixa(painel)).height).toBe(antes);
    }
  });

test('teclado: foco visível, setas, Home e End', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'celular' });
  await page.keyboard.press('Tab');
  await controle(page).focus();
  await expect(controle(page)).toHaveCSS('outline-width', '3px');
  await expect(controle(page)).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('ArrowLeft');
  expect(await dia(page)).toBe(14);
  await expect(controle(page)).toHaveAttribute('aria-valuetext', /^14 de dezembro: gastou R\$\s23,30, saldo R\$\s[\d.]+,\d\d$/);
  await page.keyboard.press('Home');
  expect(await dia(page)).toBe(1);
  await page.keyboard.press('End');
  expect(await dia(page)).toBe(15);
});

test.describe('toque', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('tocar escolhe e o dia fica; arrastar para os lados troca; arrastar para cima rola a página', async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura: 'celular' });
    await expect(controle(page)).toHaveCSS('touch-action', 'pan-y');
    await controle(page).evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 150));
    const cdp = await page.context().newCDPSession(page);
    const toque = (type: string, x?: number, y?: number) =>
      cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: x === undefined ? [] : [{ x, y: y! }] });
    const y = (await caixa(controle(page))).y + 120;
    const [x5, x12] = [await meioDoDia(page, 5), await meioDoDia(page, 12)];

    await toque('touchStart', x5, y);
    await toque('touchEnd');
    expect(await dia(page)).toBe(5);
    await expect(leitura(page)).toContainText('05/12');

    const antes = await page.evaluate(() => window.scrollY);
    await toque('touchStart', x5, y);
    for (let i = 1; i <= 8; i++) await toque('touchMove', x5 + ((x12 - x5) * i) / 8, y);
    await toque('touchEnd');
    expect(await dia(page)).toBe(12);
    expect(await page.evaluate(() => window.scrollY)).toBe(antes);

    // Começa em cima de outro dia: rolar a página não é escolher.
    await toque('touchStart', x5, y);
    for (let i = 1; i <= 10; i++) await toque('touchMove', x5, y - i * 20);
    await toque('touchEnd');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(antes + 80);
    expect(await dia(page)).toBe(12);
  });
});

test('abrir o Início não move a faixa nem o ponto: a transição é só da troca de dia', async ({ page }) => {
  await semear(page, estadoDemo());
  await page.addInitScript(() => {
    const vistas: string[] = [];
    Object.assign(window, { vistas });
    document.addEventListener('transitionrun', (e) => vistas.push((e.target as Element).getAttribute('data-parte') ?? ''), true);
  });
  const movidas = () => page.evaluate(() => (window as unknown as { vistas: string[] }).vistas.filter((p) => p === 'faixa' || p === 'ponto').sort());
  await page.clock.setFixedTime(AGORA);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(parte(page, 'ponto')).toBeAttached();
  await page.waitForTimeout(400);
  expect(await movidas()).toEqual([]);
  await controle(page).focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(movidas).toEqual(['faixa', 'ponto']);
});

test.describe('fonte grande do usuário', () => {
  for (const [fonte, width] of [[24, 1536], [32, 2100], [32, 390], [32, 360]] as const)
    test(`fonte de ${fonte}px em ${width}px: cabeçalho do painel sem sobreposição nem vazamento`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.enable');
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: fonte, fixed: fonte } });
      const demo = estadoDemo();
      await semear(page, { ...demo, ajuste: { ...demo.ajuste!, valor: demo.ajuste!.valor + 1_415_000 } });
      await abrir(page, '/', { largura: { width, height: 900 } });
      const painel = page.getByRole('region', { name: 'Seu mês, dia a dia' });
      const p = await caixa(painel);
      const textos = await painel.locator('h2, h2 + p, [data-testid="leitura-do-dia"] p').evaluateAll((es) =>
        es.map((e) => { const r = document.createRange(); r.selectNodeContents(e); const c = r.getBoundingClientRect(); return { t: e.textContent, x: c.x, y: c.y, fx: Math.max(c.right, e.getBoundingClientRect().right), fy: c.bottom, w: e.getBoundingClientRect().width }; }));
      expect(textos).toHaveLength(8);
      for (const [i, a] of textos.entries()) {
        expect(a.w, a.t!).toBeGreaterThan(20);
        expect(a.fx, a.t!).toBeLessThanOrEqual(p.x + p.width);
        for (const b of textos.slice(i + 1))
          expect(Math.min(a.fx, b.fx) - Math.max(a.x, b.x) > 1 && Math.min(a.fy, b.fy) - Math.max(a.y, b.y) > 6, `${a.t} × ${b.t}`).toBe(false);
      }
    });
});

test.describe('desenho', () => {
  test('previsão apertada chega ao zero no dia da régua; folgada vai até o fim do mês', async ({ page }) => {
    await semear(page, demoRegua('apertado'));
    await abrir(page, '/', { largura: 'notebook' });
    const c = await caixa(controle(page));
    const cobertos = Number(await page.getByRole('meter', { name: 'Régua de fôlego' }).getAttribute('aria-valuenow'));
    const passo = (await meioDoDia(page, 14)) - (await meioDoDia(page, 13));
    const inicioDeHoje = (await meioDoDia(page, 15)) - passo / 2;
    const fim = c.x + Number(await parte(page, 'previsao').getAttribute('x2'));
    expect(Math.floor((fim - inicioDeHoje) / passo + 0.01)).toBe(cobertos);
    expect(fim).toBeLessThan(c.x + c.width - passo);
  });

  test('previsão folgada termina na borda direita', async ({ page }) => {
    await semear(page, demoRegua('folgado'));
    await abrir(page, '/', { largura: 'notebook' });
    const c = await caixa(controle(page));
    expect(Math.abs(Number(await parte(page, 'previsao').getAttribute('x2')) - c.width)).toBeLessThanOrEqual(1);
  });

  for (const [reducedMotion, duracao] of [['no-preference', '0.16s'], ['reduce', '0s']] as const)
    test(`faixa e ponto com movimento ${reducedMotion}: ${duracao}`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, '/', { largura: 'notebook' });
      await page.emulateMedia({ reducedMotion });
      for (const p of ['faixa', 'ponto'])
        expect(await parte(page, p).evaluate((e) => (getComputedStyle(e).transitionProperty === 'none' ? '0s' : getComputedStyle(e).transitionDuration))).toBe(duracao);
    });
});

const CASOS = { demo: estadoDemo, folgado: () => demoRegua('folgado'), apertado: () => demoRegua('apertado'), negativo: demoSaldoNegativo, 'três dias': demoTresDias, 'sem lançamentos': demoSemMes };

for (const [nome, estado] of Object.entries(CASOS))
  for (const largura of [{ width: 360, height: 740 }, { width: 390, height: 844 }, { width: 1024, height: 768 }])
    test(`${nome} em ${largura.width}px: sem rolagem horizontal, textos dentro do painel, sem se encostar e com 12px ou mais`, async ({ page }) => {
      await semear(page, estado());
      await abrir(page, '/', { largura });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      if (nome === 'sem lançamentos') return expect(controle(page)).toHaveCount(0);
      const c = await caixa(controle(page));
      const textos = await controle(page).locator('svg text').evaluateAll((ts) =>
        ts.map((t) => { const r = t.getBoundingClientRect(); return { t: t.textContent, x: r.x, y: r.y, fx: r.right, fy: r.bottom, px: parseFloat(getComputedStyle(t).fontSize) }; }));
      for (const t of textos) {
        expect(t.px, t.t!).toBeGreaterThanOrEqual(12);
        expect(t.x, t.t!).toBeGreaterThanOrEqual(c.x - 1);
        expect(t.fx, t.t!).toBeLessThanOrEqual(c.x + c.width + 1);
      }
      for (const [i, a] of textos.entries())
        for (const b of textos.slice(i + 1))
          expect(Math.min(a.fx, b.fx) - Math.max(a.x, b.x) > 0 && Math.min(a.fy, b.fy) - Math.max(a.y, b.y) > 4, `${a.t} × ${b.t}`).toBe(false);
    });

for (const tema of ['light', 'dark'] as const)
  for (const [nome, estado] of Object.entries(CASOS))
    test(`axe: painel ${nome} (${tema})`, async ({ page }) => {
      await semear(page, estado());
      await abrir(page, '/', { largura: 'celular', tema });
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });

test('barra com orçamento: trilho até o fim do valor e a parte usada em cima dele', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'celular' });
  const linha = page.getByRole('region', { name: 'Onde mais foi este mês' }).getByRole('listitem').filter({ has: page.locator('[data-parte="trilho"]') });
  await expect(linha).toHaveCount(1);
  const [gasto, orcamento] = (await linha.innerText()).match(/[\d.]+,\d\d/g)!.map((v) => Number(v.replace(/\D/g, '')));
  const [trilho, barra, valor] = [(await linha.locator('[data-parte="trilho"]').boundingBox())!, (await linha.locator('[data-barra]').boundingBox())!, (await linha.locator('.valor').boundingBox())!];
  expect(Math.abs(trilho.x + trilho.width - (valor.x + valor.width))).toBeLessThanOrEqual(1);
  expect([trilho.height, barra.height, barra.x]).toEqual([8, 8, trilho.x]);
  expect(Math.abs(barra.width / trilho.width - gasto / orcamento)).toBeLessThan(0.01);
});

test('barras sem orçamento: a maior vai do fim do ícone ao fim do valor, e as outras são proporcionais', async ({ page }) => {
  const demo = estadoDemo();
  await semear(page, { ...demo, categorias: demo.categorias!.map((c) => ({ ...c, orcamento: undefined })) });
  await abrir(page, '/', { largura: 'celular' });
  const itens = page.getByRole('region', { name: 'Onde mais foi este mês' }).getByRole('listitem');
  const medidas = await itens.evaluateAll((ls) =>
    ls.map((l) => {
      const barra = l.querySelector('[data-parte="barra"]')!.getBoundingClientRect();
      const valor = l.querySelector('.valor')!;
      const icone = l.querySelector('a > :first-child')!.getBoundingClientRect();
      return { x: barra.x, largura: barra.width, fim: barra.right, altura: barra.height, fimDoValor: valor.getBoundingClientRect().right, icone: icone.right, total: Number(valor.textContent!.replace(/\D/g, '')) };
    }));
  const [maior] = medidas;
  expect(Math.abs(maior.fim - maior.fimDoValor)).toBeLessThanOrEqual(1);
  for (const m of medidas) {
    expect(m.altura).toBe(8);
    expect(m.x).toBeGreaterThan(m.icone);
    expect(Math.abs(m.largura / maior.largura - m.total / maior.total)).toBeLessThan(0.01);
  }
});
