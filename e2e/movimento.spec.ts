import { expect, test, type Page } from '@playwright/test';
import { abrir, coletarErros, demoMetas, demoRegua, estadoDemo, semear } from './apoio';

interface Animacao { alvo: string; duracao: number; espera: number; quadros: Keyframe[] }
/** Anota cada animação criada pelo app, com o alvo, os tempos e os quadros. */
const anotar = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { feitas: { alvo: string; a: Animation }[] };
    w.feitas = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = original.apply(this, args);
      const e = this as HTMLElement;
      const parte = e.dataset.depois !== undefined && !e.dataset.parte ? 'rotulo' : e.dataset.barra ? 'barra' : e.dataset.coluna ? 'coluna' : e.dataset.lancamento ? 'linha' : e.dataset.parte;
      const pai = e.parentElement;
      w.feitas.push({ alvo: parte ?? (pai?.dataset.parte === 'rolagem' ? 'caractere' : undefined) ?? (pai?.className.includes?.('numero-janela') ? 'digito' : e === document.documentElement ? 'tema' : 'cartao'), a });
      return a;
    };
  });
const feitas = (page: Page): Promise<Animacao[]> =>
  page.evaluate(() =>
    (window as unknown as { feitas: { alvo: string; a: Animation }[] }).feitas.map(({ alvo, a }) => {
      const e = a.effect as KeyframeEffect;
      const t = e.getTiming();
      return { alvo, duracao: Number(t.duration), espera: Number(t.delay), quadros: e.getKeyframes() as Keyframe[] };
    }));
const limpar = (page: Page) => page.evaluate(() => { (window as unknown as { feitas: unknown[] }).feitas.length = 0; });
const de = (as: Animacao[], alvo: string) => as.filter((a) => a.alvo === alvo);
const numero = (page: Page) => page.getByTestId('numero-valor');
const camada = (page: Page) => page.locator('[data-parte="rolagem"]');
const ir = (page: Page, nome: string) => page.getByRole('navigation').getByRole('link', { name: nome, exact: true }).click();
const parado = async (page: Page) => {
  await expect(camada(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
};
/** O dígito em que a tira começa, pela primeira posição dela. */
const inicioDosDigitos = (page: Page, as: Animacao[]) =>
  page.evaluate(([ys]) => ys, [de(as, 'digito').map((d) => {
    const y = (q: Keyframe) => Math.abs(parseFloat(/translateY\((-?[\d.]+)px\)/.exec(String(q.transform))![1]));
    return [y(d.quadros[0]), y(d.quadros[1])];
  })]);
async function registrar(page: Page, valor: string) {
  await page.getByLabel('Valor').fill(valor);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Lançamento salvo')).toBeVisible();
}

/** O painel fica abaixo da primeira tela e só se anima ao ser visto: rola até ele e volta ao topo. */
const verOPainel = async (page: Page) => {
  await page.getByRole('region', { name: 'Seu mês, dia a dia' }).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await expect.poll(async () => de(await feitas(page), 'coluna').length).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  await page.evaluate(() => scrollTo(0, 0));
};

test.beforeEach(({ page }) => anotar(page));

for (const [nome, largura] of [['celular', 'celular'], ['notebook', 'notebook']] as const)
  test(`${nome}: tempos da entrada`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura, movimento: true });
    await parado(page);
    await page.getByRole('slider').scrollIntoViewIfNeeded();
    await expect.poll(async () => de(await feitas(page), 'coluna').length).toBeGreaterThan(0);
    const as = await feitas(page);
    const cartoes = de(as, 'cartao');
    expect(cartoes.map((c) => [c.duracao, c.espera])).toEqual([0, 70, 140, 210, 280].map((e) => [500, e]));
    for (const c of cartoes) {
      expect(c.quadros[0]).toMatchObject({ opacity: '0', transform: 'translateY(14px)' });
      expect(c.quadros[0].filter).toBe(largura === 'notebook' ? 'blur(8px)' : undefined);
    }
    expect(de(as, 'preenchimento').map((r) => [r.duracao, r.espera, r.quadros[0].transform])).toEqual([[700, 250, 'scaleX(0)']]);
    expect(de(as, 'digito').map((d) => [d.duracao, d.espera])).toEqual([0, 50, 100, 150].map((e) => [700, e]));
    expect((await inicioDosDigitos(page, as)).map((d) => d[0])).toEqual([0, 0, 0, 0]);
    const barras = de(as, 'barra');
    expect(barras.map((b) => b.duracao)).toEqual([600, 600, 600]);
    expect(barras.map((b) => b.espera - barras[0].espera)).toEqual([0, 90, 180]);
    expect(de(as, 'saldo').map((l) => l.duracao)).toEqual([900]);
    const colunas = de(as, 'coluna');
    expect(new Set(colunas.map((c) => c.duracao))).toEqual(new Set([500]));
    expect(colunas.every((c) => (c.espera - colunas[0].espera) % 20 === 0)).toBe(true);
    // A área, a média, a previsão e o ponto só depois da linha e da última coluna.
    const fim = Math.max(de(as, 'saldo')[0].espera + 900, ...colunas.map((c) => c.espera + 500));
    // No celular, a previsão não tem rótulo.
    for (const parte of ['area', 'media', 'previsao', 'ponto', ...(largura === 'notebook' ? ['rotulo'] : [])]) expect(de(as, parte).map((p) => [p.duracao, p.espera])).toEqual([[300, fim]]);
    // Nada além de transform, opacity, filter e o traço.
    const props = new Set(as.flatMap((a) => a.quadros.flatMap((q) => Object.keys(q))));
    for (const p of ['offset', 'computedOffset', 'easing', 'composite', 'transform', 'transformOrigin', 'opacity', 'filter', 'strokeDasharray', 'strokeDashoffset']) props.delete(p);
    expect([...props]).toEqual([]);
  });

test('no celular, as barras e o painel esperam entrar na tela', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'celular', movimento: true });
  await parado(page);
  const estado = () => page.evaluate(() => ['[data-barra]', '[data-coluna]', '[data-parte="saldo"]'].map((s) => document.querySelector(s)!.getAnimations()[0]?.playState ?? 'pronto'));
  expect(await estado()).toEqual(['paused', 'paused', 'paused']);
  await page.getByRole('region', { name: 'Onde mais foi este mês' }).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await expect.poll(estado).toEqual(['pronto', 'paused', 'paused']);
  await page.getByRole('slider').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await expect.poll(estado).toEqual(['pronto', 'pronto', 'pronto']);
  // Sair e voltar não repete.
  await limpar(page);
  await ir(page, 'Ajustes');
  await ir(page, 'Início');
  await expect(numero(page)).toBeVisible();
  await page.waitForTimeout(300);
  expect(await feitas(page)).toEqual([]);
});

test('sem IntersectionObserver, as barras e o painel aparecem prontos', async ({ page }) => {
  await page.addInitScript(() => { delete (window as Partial<Window & typeof globalThis>).IntersectionObserver; });
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'celular', movimento: true });
  await parado(page);
  const as = await feitas(page);
  expect([...de(as, 'barra'), ...de(as, 'coluna'), ...de(as, 'saldo')]).toEqual([]);
});

test('voltar de outra tela não repete a entrada', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'desktop', movimento: true });
  await parado(page);
  await verOPainel(page);
  await limpar(page);
  for (const tela of ['Lançamentos', 'Ajustes']) {
    await ir(page, tela);
    await expect(page.getByRole('heading', { level: 1, name: tela })).toBeVisible();
    await ir(page, 'Início');
    await expect(numero(page)).toBeVisible();
  }
  await page.waitForTimeout(300);
  expect(await feitas(page)).toEqual([]);
  await expect(camada(page)).toHaveCount(0);
});

test('voltar depois de registrar: o número rola do último valor, a linha chega e a régua e as barras acompanham', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'desktop', movimento: true });
  await parado(page);
  await verOPainel(page);
  await expect(numero(page)).toHaveText('R$14,19');
  await limpar(page);
  await ir(page, 'Lançamentos');
  await registrar(page, '5,00');
  await ir(page, 'Início');
  await expect(camada(page)).toHaveCount(1);
  const as = await feitas(page);
  await expect(numero(page)).toHaveText(/^R\$\d,\d\d$/);
  await parado(page);
  const final = (await numero(page).textContent())!.replace(/\D/g, '');
  // Cada dígito parte do que estava na mesma casa ("14,19") e chega ao novo.
  const digitos = await inicioDosDigitos(page, as);
  expect(digitos).toHaveLength(final.length);
  const alturaDe = (i: number) => digitos[i][1] / Number(final[i]);
  [...'1419'.slice(-final.length)].forEach((antes, i) => {
    if (Number(final[i])) expect(Math.round(digitos[i][0] / alturaDe(i))).toBe(Number(antes));
  });
  expect(de(as, 'linha').map((l) => [l.duracao, l.quadros[0].transform, l.quadros[0].opacity])).toEqual([[500, 'translateX(-16px)', '0']]);
  expect(de(as, 'preenchimento').map((r) => r.duracao)).toEqual([500]);
  expect(de(as, 'preenchimento')[0].quadros[0].transform).toMatch(/^scaleX\(1\./);
  expect(de(as, 'cartao')).toEqual([]);
  // A segunda volta, sem nada novo, fica parada.
  await limpar(page);
  await ir(page, 'Ajustes');
  await ir(page, 'Início');
  await page.waitForTimeout(300);
  expect(await feitas(page)).toEqual([]);
});

test('a barra parte do tamanho anterior, mesmo na largura mínima, e nunca passa do cartão', async ({ page }) => {
  const hoje = estadoDemo();
  const comida = hoje.lancamentos.find((l) => l.categoriaId === 'comida')!;
  // Sem orçamento: a barra de Comida encolhe quando outra categoria passa a ser a maior.
  await semear(page, { ...hoje, categorias: hoje.categorias!.map((c) => ({ ...c, orcamento: undefined })), lancamentos: [{ ...comida, valor: 500 }] });
  // Segura cada animação no primeiro quadro, o de maior escala.
  await page.addInitScript(() => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = original.apply(this, args);
      if ((this as HTMLElement).dataset.barra && (window as unknown as { segurar?: boolean }).segurar) a.pause();
      return a;
    };
  });
  await abrir(page, '/', { largura: 'celular', movimento: true });
  const cartao = page.getByRole('region', { name: 'Onde mais foi este mês' });
  await cartao.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await expect.poll(async () => page.locator('[data-barra]').evaluate((b) => b.getBoundingClientRect().width)).toBeGreaterThan(100);
  await parado(page);
  const cheia = await page.locator('[data-barra="comida"]').evaluate((b) => b.getBoundingClientRect().width);
  await page.evaluate(() => { (window as unknown as { segurar: boolean }).segurar = true; });
  await limpar(page);
  await ir(page, 'Lançamentos');
  await page.getByText('Mercado', { exact: true }).click();
  await registrar(page, '600,00');
  await ir(page, 'Início');
  await expect(numero(page)).toBeVisible();
  const barras = de(await feitas(page), 'barra');
  expect(barras.map((b) => b.duracao)).toEqual([500]);
  const agora = await page.locator('[data-barra="comida"]').evaluate((b) => [b.getBoundingClientRect().width, (b as HTMLElement).offsetWidth]);
  expect(agora[0]).toBeCloseTo(cheia, 0);
  expect(agora[1]).toBe(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('com orçamento, a barra anima com a mesma proporção que mostra', async ({ page }) => {
  const demo = estadoDemo();
  const comida = demo.lancamentos.find((l) => l.categoriaId === 'comida')!;
  await semear(page, {
    ...demo,
    categorias: demo.categorias!.map((c) => ({ ...c, orcamento: c.id === 'comida' ? 10_000 : undefined })),
    lancamentos: [{ ...comida, valor: 4_000 }],
  });
  await abrir(page, '/', { largura: 'desktop', movimento: true });
  await parado(page);
  await limpar(page);
  await ir(page, 'Lançamentos');
  await page.locator('main form').getByText('Comida', { exact: true }).click();
  await registrar(page, '40,00');
  await ir(page, 'Início');
  await expect(numero(page)).toBeVisible();
  // De 40% para 80% do orçamento: começa na metade do tamanho novo.
  const [barra] = de(await feitas(page), 'barra');
  expect(parseFloat(/scaleX\(([\d.]+)\)/.exec(String(barra.quadros[0].transform))![1])).toBeCloseTo(0.5, 1);
});

test('imprimir sem rolar: o painel e as barras saem prontos', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'celular', movimento: true });
  await parado(page);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('mais de 3 registros, ou remover e desfazer: as linhas não chegam da esquerda', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'desktop', movimento: true });
  await parado(page);
  await ir(page, 'Lançamentos');
  for (let i = 0; i < 4; i++) await registrar(page, '1,00');
  await ir(page, 'Início');
  await parado(page);
  await ir(page, 'Lançamentos');
  await page.getByRole('button', { name: /^Remover / }).first().click();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await ir(page, 'Início');
  await parado(page);
  expect(de(await feitas(page), 'linha')).toEqual([]);
});

test('o valor muda no meio da rolagem: termina no texto certo, sem sobra no DOM', async ({ page }) => {
  const erros = coletarErros(page);
  await semear(page, demoMetas());
  await abrir(page, '/', { largura: 'desktop', movimento: true });
  const antes = await numero(page).textContent();
  const pular = page.getByRole('button', { name: /^Pular este mês/ });
  await pular.first().click();
  await expect(camada(page)).toHaveCount(1);
  await page.waitForTimeout(120);
  await pular.first().click();
  await expect(camada(page)).toHaveCount(1);
  const meio = await numero(page).textContent();
  expect(meio).not.toBe(antes);
  await page.waitForTimeout(120);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await parado(page);
  await expect(numero(page)).toHaveText(antes!);
  await expect(numero(page)).toHaveCSS('opacity', '1');
  expect(await numero(page).evaluate((e) => [e.children.length, e.parentElement!.querySelectorAll('.numero-janela').length])).toEqual([2, 0]);
  expect(erros).toEqual([]);
});

/**
 * Pinta os caracteres do número que rola de vermelho e azul, alternados, em modo "tela" sobre preto: onde dois se
 * cobrem, o pixel fica magenta. Devolve quantos, em vários instantes da rolagem.
 */
async function cobertos(page: Page, instantes: number[]) {
  const clip = await page.evaluate(() => {
    const camada = document.querySelector<HTMLElement>('[data-parte="rolagem"]')!;
    const feitas = (window as unknown as { feitas: { a: Animation }[] }).feitas.map(({ a }) => a);
    feitas.filter((a) => !camada.contains((a.effect as KeyframeEffect).target)).forEach((a) => a.finish());
    Object.assign(camada.style, { background: '#000', isolation: 'isolate', transition: 'none', outline: '12px solid #000' });
    ([...camada.children] as HTMLElement[]).forEach((e, i) => Object.assign(e.style, { color: i % 2 ? '#00f' : '#f00', mixBlendMode: 'screen' }));
    const { x, y, width, height } = camada.getBoundingClientRect();
    return { x, y, width, height };
  });
  const contagens: number[] = [];
  for (const t of instantes) {
    await page.evaluate((t) => document.querySelectorAll('[data-parte="rolagem"] *').forEach((e) => e.getAnimations().forEach((a) => {
      a.pause();
      a.currentTime = Math.min(t, Number(a.effect!.getComputedTiming().endTime) - 0.01);
    })), t);
    const foto = (await page.screenshot({ clip })).toString('base64');
    contagens.push(await page.evaluate(async (s) => {
      const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
      const c = new OffscreenCanvas(i.width, i.height).getContext('2d')!;
      c.drawImage(i, 0, 0);
      const { data } = c.getImageData(0, 0, i.width, i.height);
      let n = 0;
      for (let p = 0; p < data.length; p += 4) if (data[p] > 128 && data[p + 2] > 128) n++;
      return n;
    }, foto));
  }
  return contagens;
}
/** Segura as animações do número assim que são criadas. */
const segurarNumero = (page: Page) =>
  page.addInitScript(() => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = original.apply(this, args);
      if (this.closest('[data-parte="rolagem"]')) a.pause();
      return a;
    };
  });
const INSTANTES = [0, 20, 40, 60, 80, 100, 120, 150, 180, 200, 230, 260, 300, 340, 390, 440, 500, 560, 640, 720, 800];
/** Alguns pixels de borda suavizada não contam como cobrir. Sem o deslize, passam de 700. */
const ENCOSTO = 5;

for (const largura of ['celular', 'desktop'] as const)
  test(`${largura}: os dígitos não se cobrem, nem na entrada nem na volta com muitos "1"`, async ({ page }) => {
    await segurarNumero(page);
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura, movimento: true });
    await page.evaluate(() => document.fonts.ready);
    expect(Math.max(...(await cobertos(page, INSTANTES)))).toBeLessThanOrEqual(ENCOSTO);
    await page.evaluate(() => document.querySelectorAll('[data-parte="rolagem"] *').forEach((e) => e.getAnimations().forEach((a) => a.finish())));
    await expect(camada(page)).toHaveCount(0);
    // De R$ 14,19 para R$ 11,11: o "2" e o "3" passam por uma casa que termina estreita.
    await ir(page, 'Lançamentos');
    await registrar(page, '3,08');
    await ir(page, 'Início');
    await expect(numero(page)).toHaveText('R$11,11');
    await expect(camada(page)).toHaveCount(1);
    expect(Math.max(...(await cobertos(page, INSTANTES)))).toBeLessThanOrEqual(ENCOSTO);
  });

test('interrompido, o número novo parte de onde cada caractere estava', async ({ page }) => {
  await segurarNumero(page);
  await semear(page, demoMetas());
  await abrir(page, '/', { largura: 'desktop', movimento: true });
  const centros = () => page.evaluate(() => [...document.querySelectorAll('[data-parte="rolagem"] > *')].map((e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }));
  await page.evaluate(() => document.querySelectorAll('[data-parte="rolagem"] *').forEach((e) => e.getAnimations().forEach((a) => { a.currentTime = 90; })));
  const antes = await centros();
  await page.getByRole('button', { name: /^Pular este mês/ }).nth(1).click();
  const depois = await centros();
  expect(depois).toHaveLength(antes.length);
  depois.forEach((x, i) => expect(Math.abs(x - antes[i])).toBeLessThanOrEqual(1));
});

for (const largura of [{ width: 360, height: 740 }, { width: 1440, height: 900 }])
  test(`${largura.width}: o fim da rolagem cai exatamente no texto, sem esticar a página`, async ({ page }) => {
    await page.addInitScript(() => {
      const original = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const a = original.apply(this, args);
        a.pause();
        return a;
      };
    });
    await semear(page, demoRegua('folgado'));
    await abrir(page, '/', { largura, movimento: true });
    await expect(camada(page)).toHaveCount(1);
    const pagina = () => page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    const durante = await pagina();
    expect(durante[0]).toBeLessThanOrEqual(largura.width);
    // Tudo no último quadro, com a camada ainda na tela.
    await page.evaluate(() => document.getAnimations().forEach((a) => { a.currentTime = Number(a.effect!.getComputedTiming().endTime) - 0.001; }));
    const area = { ...(await page.getByTestId('cartao-principal').boundingBox())! };
    area.height = 230;
    const rolando = await page.screenshot({ clip: area });
    await page.evaluate(() => { document.querySelector('[data-parte="rolagem"]')!.remove(); document.querySelector<HTMLElement>('[data-testid="numero-valor"]')!.style.opacity = ''; });
    const texto = await page.screenshot({ clip: area });
    const diferentes = await page.evaluate(async ([a, b]) => {
      const ler = async (s: string) => {
        const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
        const c = new OffscreenCanvas(i.width, i.height).getContext('2d')!;
        c.drawImage(i, 0, 0);
        return c.getImageData(0, 0, i.width, i.height).data;
      };
      const [x, y] = [await ler(a), await ler(b)];
      let n = 0;
      for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 240) n++;
      return n;
    }, [rolando.toString('base64'), texto.toString('base64')]);
    expect(diferentes).toBeLessThanOrEqual(40);
    expect(await pagina()).toEqual(durante);
  });

for (const largura of ['celular', 'notebook', 'desktop'] as const)
  for (const demo of [true, false])
    test(`${largura}: CLS 0 na entrada (${demo ? 'exemplo' : 'dados da pessoa'})`, async ({ page }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { saltos: unknown[] };
        w.saltos = [];
        new PerformanceObserver((l) => l.getEntries().forEach((e) => {
          const s = e as unknown as { value: number; sources: { node?: Element }[] };
          w.saltos.push([s.value, ...s.sources.map((f) => f.node?.nodeName + '.' + (f.node as HTMLElement)?.className)]);
        })).observe({ type: 'layout-shift', buffered: true });
      });
      await semear(page, { ...estadoDemo(), demo });
      await abrir(page, '/', { largura, movimento: true });
      await page.waitForTimeout(1500);
      expect(await page.evaluate(() => (window as unknown as { saltos: unknown[] }).saltos)).toEqual([]);
    });

test('trocar o tema no meio da entrada não reinicia nada', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'desktop', movimento: true });
  await page.getByRole('button', { name: 'Tema escuro' }).click();
  await parado(page);
  const as = await feitas(page);
  expect(de(as, 'tema')).toHaveLength(1);
  expect([de(as, 'preenchimento').length, de(as, 'digito').length, de(as, 'saldo').length, de(as, 'cartao').length]).toEqual([1, 4, 1, 5]);
  await expect(numero(page)).toHaveText('R$14,19');
});

test('movimento reduzido: tudo pronto, também na volta com gasto novo, e sem luz', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'desktop' });
  await expect(numero(page)).toHaveText('R$14,19');
  await page.mouse.move(400, 400);
  expect(await page.getByTestId('cartao-principal').evaluate((e) => e.style.getPropertyValue('--lx'))).toBe('');
  await ir(page, 'Lançamentos');
  await registrar(page, '5,00');
  await ir(page, 'Início');
  await expect(numero(page)).not.toHaveText('R$14,19');
  expect(await feitas(page)).toEqual([]);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('"Registrar gasto" abre durante a entrada', async ({ page }) => {
  await semear(page, estadoDemo());
  await page.addInitScript(() => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args) { const a = original.apply(this, args); a.pause(); return a; };
  });
  await abrir(page, '/', { largura: 'celular', movimento: true });
  const b = (await page.getByRole('link', { name: 'Registrar gasto' }).boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page).toHaveURL(/lancamentos/);
});

test.describe('luz do cartão principal', () => {
  const centro = (page: Page) => page.getByTestId('cartao-principal').evaluate((e) => { const s = getComputedStyle(e); return [s.getPropertyValue('--lx'), s.getPropertyValue('--ly')].map(parseFloat); });

  test('segue o mouse e volta ao canto ao sair', async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura: 'desktop', movimento: true });
    await parado(page);
    expect(await centro(page)).toEqual([88, 0]);
    const c = (await page.getByTestId('cartao-principal').boundingBox())!;
    await page.mouse.move(c.x + c.width * 0.25, c.y + c.height * 0.5);
    // Suave: não pula para o ponteiro.
    const logo = (await centro(page))[0];
    expect(logo).toBeGreaterThan(25.5);
    await expect.poll(async () => (await centro(page)).map(Math.round)).toEqual([25, 50]);
    await page.mouse.move(c.x + c.width * 0.25, c.y - 30);
    await expect.poll(async () => (await centro(page)).map(Math.round)).toEqual([88, 0]);
  });

  test('fica no canto depois de sair da tela pelo botão do cartão', async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura: 'desktop', movimento: true });
    await page.getByRole('link', { name: 'Registrar gasto' }).click();
    await expect(page).toHaveURL(/lancamentos/);
    await page.mouse.move(5, 500);
    await page.goBack();
    await expect(numero(page)).toBeVisible();
    await expect.poll(async () => (await centro(page)).map(Math.round)).toEqual([88, 0]);
  });

  test('no toque, nada acontece', async ({ browser }) => {
    const contexto = await browser.newContext({ hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
    const page = await contexto.newPage();
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura: 'celular', movimento: true });
    const c = (await page.getByTestId('cartao-principal').boundingBox())!;
    await page.touchscreen.tap(c.x + 60, c.y + 60);
    await page.waitForTimeout(200);
    expect(await centro(page)).toEqual([88, 0]);
    await contexto.close();
  });
});
