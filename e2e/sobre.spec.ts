import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, coletarErros, estadoDemo, HOJE, LARGURAS as TELAS, semear, type Tema } from './apoio';

const LARGURAS = [
  { nome: '390', tamanho: { width: 390, height: 844 } },
  { nome: '1024', tamanho: { width: 1024, height: 768 } },
  { nome: '1440', tamanho: { width: 1440, height: 900 } },
];
const TEMAS: Tema[] = ['light', 'dark'];

const rolagemHorizontal = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
/** O anúncio do leitor de tela (status) traz a frase completa do número, meio segundo depois de digitar. */
const numero = (page: Page) => page.getByRole('status');
const valor = (page: Page) => page.getByTestId('numero-valor');
const abertura = (page: Page) => page.getByRole('region', { name: 'Quanto dá para gastar hoje?' });
/** `--bloco-numero`. */
const LIMAO = 'rgb(207, 242, 90)';

for (const { nome, tamanho } of LARGURAS)
  for (const tema of TEMAS)
    test(`/sobre em ${nome} (${tema === 'dark' ? 'escuro' : 'claro'}): axe sem violações, sem rolagem lateral e sem a moldura do app`, async ({ page }) => {
      // Mesmo com os dados de exemplo gravados, a apresentação não mostra navegação nem aviso de demo.
      await semear(page, estadoDemo());
      await abrir(page, '/sobre', { largura: tamanho, tema });
      await expect(numero(page)).toContainText('Você pode gastar hoje 50 reais por dia');
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      expect(await rolagemHorizontal(page)).toBeLessThanOrEqual(0);
      await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
      await expect(page.getByRole('complementary', { name: 'Modo demonstração' })).toHaveCount(0);
      await expect(page.getByRole('heading', { level: 1, name: 'Quanto dá para gastar hoje?' })).toBeVisible();
    });

test('o app continua com a navegação em /', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'celular' });
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
});

test('a conta responde ao que a pessoa digita', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' });
  // 15/12 (relógio fixo): 17 dias até o fim do mês, contando hoje.
  await page.getByLabel('Quanto você tem hoje, em reais').fill('1.700');
  await page.getByLabel('Contas que ainda vencem este mês, em reais (opcional)').fill('');
  await expect(numero(page)).toContainText('Você pode gastar hoje 100 reais por dia');
  await expect(page.getByText('São R$ 1.700,00 divididos pelos 17 dias até 31/12, contando hoje.')).toBeVisible();
  await page.getByLabel('Contas que ainda vencem este mês, em reais (opcional)').fill('2.000');
  await expect(numero(page)).toContainText('Faltam 300 reais para fechar o mês');
  await page.getByLabel('Quanto você tem hoje, em reais').fill('abc');
  await expect(page.getByText('Digite quanto você tem, por exemplo 1.200,00.')).toBeVisible();
  await expect(page.getByLabel('Quanto você tem hoje, em reais')).toHaveAttribute('aria-invalid', 'true');
});

test('"Abrir o app" leva ao Início; sem dados, a primeira tela tem o caminho de volta para /sobre', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' });
  await page.getByRole('link', { name: 'Abrir o app' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  await page.getByRole('link', { name: 'O que é o grana.app?' }).click();
  await expect(page).toHaveURL(/\/sobre$/);
});

test('"Ver com dados de exemplo" abre o Início com o demo e limpa a URL', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' });
  await page.getByRole('link', { name: 'Ver com dados de exemplo' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeVisible();
  await expect(page.getByText('Você está vendo dados de exemplo')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('"Ver com dados de exemplo" não troca os dados de quem já usa o app', async ({ page }) => {
  await semear(page, { ...estadoDemo(), demo: false });
  await abrir(page, '/?exemplo', { largura: 'celular' });
  await expect(page.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeVisible();
  await expect(page.getByText('Você está vendo dados de exemplo')).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
});

test('/sobre tem título, descrição e Open Graph próprios', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' });
  await expect(page).toHaveTitle('grana.app: quanto dá para gastar hoje');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /divide pelos dias que faltam/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'grana.app: quanto dá para gastar hoje');
  const imagem = page.locator('meta[property="og:image"]');
  await expect(imagem).toHaveAttribute('content', /opengraph-image/);
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /^Quanto dá para gastar hoje\?.*R\$ 50,00 por dia/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  // O endereço existe e é uma imagem (o domínio é o de produção; aqui, o mesmo caminho no servidor do teste).
  const { pathname, search } = new URL((await imagem.getAttribute('content'))!);
  const resposta = await page.request.get(pathname + search);
  expect([resposta.status(), resposta.headers()['content-type']]).toEqual([200, 'image/png']);
});

test.describe('fonte do navegador a 200%', () => {
  for (const largura of [{ width: 360, height: 780 }, { width: 1440, height: 900 }])
    test(`sem rolagem lateral em ${largura.width}px`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.enable');
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
      await abrir(page, '/sobre', { largura });
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');
      // Nenhuma palavra dos títulos passa do respiro do cartão.
      for (const titulo of await page.getByRole('heading').all())
        expect(await titulo.evaluate((t) => t.scrollWidth - t.clientWidth), await titulo.innerText()).toBeLessThanOrEqual(1);
      // Nem a régua, com a legenda dela.
      for (const exemplo of await page.getByRole('region', { name: 'Até onde o dinheiro chega' }).getByRole('listitem').all())
        expect(await exemplo.evaluate((li) => {
          const respiro = li.closest('section')!.getBoundingClientRect().right - parseFloat(getComputedStyle(li.closest('section')!).paddingRight);
          return Math.max(...[li, ...li.querySelectorAll('p, span')].map((e) => e.getBoundingClientRect().right)) - respiro;
        })).toBeLessThanOrEqual(1);
      // O pior caso: um valor longo nas duas lacunas (o campo cresce com o texto).
      await page.getByLabel('Quanto você tem hoje, em reais').fill('1.000.000,00');
      await page.getByLabel('Contas que ainda vencem este mês, em reais (opcional)').fill('1.000.000,00');
      expect(await rolagemHorizontal(page)).toBeLessThanOrEqual(0);
    });
});

test('com movimento reduzido, o número não anima', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' }); // abrir() já emula reducedMotion: 'reduce'
  await expect(valor(page)).toHaveText('R$50,00');
  await expect(page.locator('[data-parte="rolagem"]')).toHaveCount(0);
  await page.getByLabel('Quanto você tem hoje, em reais').fill('1.700');
  await expect(valor(page)).toHaveText('R$79,41');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('pelo teclado: tema, lacunas e ações, com o foco visível', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' });
  for (const nome of ['Tema claro', 'Tema escuro']) {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: nome })).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Quanto você tem hoje, em reais')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Contas que ainda vencem este mês, em reais (opcional)')).toBeFocused();
  // O anel fica na pílula inteira, não no texto digitado.
  await expect(page.locator('.lacuna').nth(1)).toHaveCSS('outline', `3px solid ${LIMAO}`);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Abrir o app' }).first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Ver com dados de exemplo' }).first()).toBeFocused();
  await expect(page.getByRole('link', { name: 'Ver com dados de exemplo' }).first()).toHaveCSS('outline', `3px solid ${LIMAO}`);
  // Depois da abertura, só a faixa do fim e o rodapé recebem foco.
  for (const nome of ['Abrir o app', 'Ver com dados de exemplo', 'Código no GitHub']) {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: nome }).last()).toBeFocused();
  }
});

test.describe('sem erro no console nem de hidratação', () => {
  for (const largura of ['celular', 'desktop'] as const)
    test(`/sobre em ${largura}`, async ({ page }) => {
      const erros = coletarErros(page);
      await abrir(page, '/sobre', { largura });
      await expect(numero(page)).toContainText('Você pode gastar hoje');
      expect(erros).toEqual([]);
    });

  test('/ com os dados de exemplo', async ({ page }) => {
    const erros = coletarErros(page);
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura: 'celular' });
    await expect(page.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeVisible();
    expect(erros).toEqual([]);
  });

  test('/?exemplo sem dados', async ({ page }) => {
    const erros = coletarErros(page);
    await abrir(page, '/?exemplo', { largura: 'celular' });
    await expect(page.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeVisible();
    expect(erros).toEqual([]);
  });
});

test('"Ver com dados de exemplo" não apaga quem só registrou gastos, sem saldo', async ({ page }) => {
  const umGasto = { id: 'g1', tipo: 'gasto' as const, valor: 1_500, data: HOJE, descricao: 'Pão', criadoEm: '2026-12-15T09:00:00-03:00' };
  await semear(page, { ajuste: null, contas: [], lancamentos: [umGasto] });
  await abrir(page, '/?exemplo', { largura: 'celular' });
  await expect(page.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeVisible();
  await expect(page.getByText('Você está vendo dados de exemplo')).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  // A primeira tela também não oferece trocar pelos dados de exemplo.
  await expect(page.getByRole('button', { name: 'Ver com dados de exemplo' })).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Lançamentos' }).click();
  await expect(page.getByText('Pão')).toBeVisible();
});

test('página que não existe: 404 em português com caminho para o Início', async ({ page }) => {
  const resposta = await page.goto('/nao-existe');
  expect(resposta?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Esta página não existe' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.getByRole('link', { name: 'Ir para o Início' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('exemplos da régua: mês fixo, data e dias coerentes para o leitor de tela', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' });
  const reguas = page.getByRole('meter', { name: 'Régua de fôlego' });
  await expect(reguas).toHaveCount(3);
  await expect(reguas.nth(2)).toHaveAttribute('aria-valuetext', 'Seu dinheiro cobre 16 de 20 dias. Apertado: faltam 4 dias.');
  await expect(page.getByText('Exemplos num dia 12 de dezembro: 20 dias até 31/12, contando hoje.')).toBeVisible();
});

for (const tamanho of [TELAS.celular, { width: 360, height: 740 }])
  test(`${tamanho.width} x ${tamanho.height}: o número e "Abrir o app" aparecem inteiros sem rolar`, async ({ page }) => {
    await abrir(page, '/sobre', { largura: tamanho });
    await page.evaluate(() => document.fonts.ready);
    await expect(valor(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: 'Abrir o app' }).first()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

test('o tema escolhido em /sobre vale na página e no app', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' });
  await page.getByRole('button', { name: 'Tema escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await expect(page.getByRole('button', { name: 'Tema escuro' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(15, 9, 24)');
  await page.getByRole('link', { name: 'Abrir o app' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tema escuro' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(15, 9, 24)');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
});

test('o número rola do zero uma vez, ao abrir; ao digitar, só um fade; os blocos não se mexem', async ({ page }) => {
  // Cada camada de rolagem que entrou na página, desde o começo.
  await page.addInitScript(() => {
    const w = window as unknown as { rolagens: number; animadas: unknown[] };
    w.rolagens = 0;
    // As animações pedidas, para não depender de lê-las enquanto ainda rodam.
    w.animadas = [];
    const { animate } = Element.prototype;
    Element.prototype.animate = function (quadros, opcoes) {
      w.animadas.push([(opcoes as KeyframeAnimationOptions).duration, Object.keys((quadros as Keyframe[])[0])]);
      return animate.call(this, quadros, opcoes);
    };
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
      if ((n as HTMLElement).dataset?.parte === 'rolagem') w.rolagens++;
    }))).observe(document, { childList: true, subtree: true });
  });
  const rolagens = () => page.evaluate(() => (window as unknown as { rolagens: number }).rolagens);
  await abrir(page, '/sobre', { largura: 'desktop', movimento: true });
  await expect.poll(rolagens).toBe(1);
  // O texto de verdade já é o final, e nada fora do número se mexe.
  await expect(valor(page)).toHaveText('R$50,00');
  const fora = () => page.evaluate(() => document.getAnimations().filter((a) => !(a.effect as KeyframeEffect).target?.closest('.numero-caixa')).length);
  expect(await fora()).toBe(0);
  await expect(page.locator('[data-parte="rolagem"]')).toHaveCount(0);
  await expect(valor(page)).toHaveCSS('opacity', '1');

  const animadas = () => page.evaluate(() => (window as unknown as { animadas: unknown[] }).animadas);
  const antes = (await animadas()).length;
  await page.getByLabel('Quanto você tem hoje, em reais').fill('1.700');
  await expect(valor(page)).toHaveText('R$79,41');
  expect((await animadas()).slice(antes)).toEqual([[200, ['opacity']]]);

  // Ir ao app e voltar não repete.
  await page.getByRole('link', { name: 'Abrir o app' }).first().click();
  await page.getByRole('link', { name: 'O que é o grana.app?' }).click();
  await expect(valor(page)).toBeVisible();
  await page.waitForTimeout(200);
  expect(await rolagens()).toBe(1);
  // A luz do cartão não segue o mouse.
  await abertura(page).hover({ position: { x: 30, y: 30 } });
  expect(await abertura(page).evaluate((e) => getComputedStyle(e).getPropertyValue('--lx'))).toBe('88%');
});

test('passar por /sobre não muda a entrada do número no Início', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/sobre', { largura: 'celular', movimento: true });
  await expect(page.locator('[data-parte="rolagem"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Abrir o app' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeVisible();
  await expect(page.locator('[data-parte="rolagem"]')).toHaveCount(1);
  await expect(page.locator('[data-parte="rolagem"]')).toHaveCount(0);
  await expect(valor(page).filter({ visible: true })).toHaveText('R$14,19');
});

test.describe('capturas', () => {
  for (const { nome, tamanho } of LARGURAS)
    test(`${nome}: tamanho declarado igual ao do arquivo, só o tema em uso é baixado e nada muda de lugar`, async ({ page }) => {
      const pedidas: string[] = [];
      page.on('request', (r) => { if (/sobre(%2F|\/)\w+-\w+-(claro|escuro)/.test(r.url())) pedidas.push(r.url()); });
      await page.addInitScript(() => {
        const w = window as unknown as { mudou: number };
        w.mudou = 0;
        new PerformanceObserver((l) => l.getEntries().forEach((e) => { w.mudou += (e as unknown as { value: number }).value; })).observe({ type: 'layout-shift', buffered: true });
      });
      await abrir(page, '/sobre', { largura: tamanho, tema: 'dark' });
      const visiveis = page.locator('.captura img:visible');
      await expect(visiveis).toHaveCount(nome === '390' ? 3 : 4);
      for (const i of await visiveis.all()) {
        await i.scrollIntoViewIfNeeded();
        await expect.poll(() => i.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth)).toBeTruthy();
        expect(await i.getAttribute('alt')).toMatch(/grana\.app|Seu mês/);
        const arquivo = await i.evaluate(async (e: HTMLImageElement) => {
          const original = new Image();
          original.src = new URL(e.src).searchParams.get('url')!;
          await original.decode();
          return [original.naturalWidth, original.naturalHeight, Number(e.getAttribute('width')), Number(e.getAttribute('height'))];
        });
        expect(arquivo.slice(2)).toEqual(arquivo.slice(0, 2));
      }
      expect(pedidas.filter((u) => u.includes('claro'))).toEqual([]);
      expect(await page.evaluate(() => (window as unknown as { mudou: number }).mudou)).toBeLessThan(0.02);
    });

  // Com a fonte a 200%, a versão de computador começa em 2048px.
  for (const [width, fonte] of [[390, 16], [360, 32], [1024, 16], [1440, 16], [2048, 32]])
    test(`${width}, fonte de ${fonte}px: a borda de baixo dos cartões corta o Início da abertura e Lançamentos`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.enable');
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: fonte, fixed: 13 } });
      await abrir(page, '/sobre', { largura: { width, height: 900 } });
      for (const captura of await page.locator('.captura-cortada:visible').all()) {
        const [cartao, moldura, imagem] = await captura.evaluate((c) => [c.closest('section')!, c, [...c.querySelectorAll('img')].find((i) => i.offsetWidth)!].map((e) => {
          const r = e.getBoundingClientRect();
          return { topo: r.top, base: r.bottom, direita: r.right, largura: r.width };
        }));
        expect(imagem.base).toBeGreaterThan(cartao.base);
        expect(moldura.topo).toBeGreaterThan(cartao.topo);
        expect(moldura.direita).toBeLessThan(cartao.direita);
        if (width >= 1024) expect(moldura.largura).toBeLessThanOrEqual(300);
        // Rolar até a captura não rola o cartão por dentro.
        await captura.locator('img:visible').scrollIntoViewIfNeeded();
        expect(await captura.evaluate((c) => [c.scrollTop, c.closest('section')!.scrollTop])).toEqual([0, 0]);
      }
    });
});

test('a página alinha com o app: 1200px no computador, 592px no tablet, margem de 16px no celular', async ({ page }) => {
  for (const [width, x, largura] of [[1440, 152, 1136], [1024, 32, 960], [768, 104, 560], [390, 16, 358]]) {
    await abrir(page, '/sobre', { largura: { width, height: 900 } });
    const c = (await abertura(page).boundingBox())!;
    expect([c.x, c.width]).toEqual([x, largura]);
  }
});

for (const width of [360, 1440])
  test(`${width}: toques de 44px ou mais`, async ({ page }) => {
    await abrir(page, '/sobre', { largura: { width, height: 800 } });
    for (const alvo of await page.locator('a:visible, button:visible, .lacuna input:visible').all()) {
      const c = (await alvo.boundingBox())!;
      expect(c.height, await alvo.innerText()).toBeGreaterThanOrEqual(44);
      expect(c.width).toBeGreaterThanOrEqual(44);
    }
  });

for (const tema of TEMAS)
  test(`erro numa lacuna (${tema === 'dark' ? 'escuro' : 'claro'}): cor, ícone e texto do cartão roxo, sem violação do axe`, async ({ page }) => {
    await abrir(page, '/sobre', { largura: 'celular', tema });
    await page.getByLabel('Quanto você tem hoje, em reais').fill('abc');
    const erro = page.getByText('Digite quanto você tem, por exemplo 1.200,00.');
    await expect(erro).toHaveCSS('color', 'rgb(255, 156, 136)');
    await expect(erro.locator('svg')).toBeVisible();
    await expect(page.locator('.lacuna').first()).toHaveCSS('border-color', 'rgb(255, 156, 136)');
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });

test('360px: valores longos nas duas lacunas cabem na tela', async ({ page }) => {
  await abrir(page, '/sobre', { largura: { width: 360, height: 780 } });
  await page.getByLabel('Quanto você tem hoje, em reais').fill('1.234.567,89');
  await page.getByLabel('Contas que ainda vencem este mês, em reais (opcional)').fill('234.567,89');
  await expect(valor(page)).toHaveText('R$58.823,52');
  expect(await rolagemHorizontal(page)).toBeLessThanOrEqual(0);
  const cartao = (await abertura(page).boundingBox())!;
  for (const dentro of [valor(page), ...(await page.locator('.lacuna').all())]) {
    const c = (await dentro.boundingBox())!;
    expect(c.x + c.width).toBeLessThanOrEqual(cartao.x + cartao.width - 23);
  }
});
