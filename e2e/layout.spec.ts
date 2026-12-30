import { expect, test, type Page } from '@playwright/test';
import { abrir, AGORA, demoCotaEstourada, demoRegua, estadoDemo, semear, type Estado } from './apoio';
import { CATEGORIAS_INICIAIS } from '../src/lib/categorias/catalogo';

const semScrollHorizontal = async (page: Page) => {
  const [scroll, largo] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(scroll).toBeLessThanOrEqual(largo);
};
const ANTES = new Date(AGORA.getTime() - 3600_000).toISOString();

test.describe('Início', () => {
  for (const largura of ['notebook', 'desktop'] as const)
    for (const quantas of [1, 5])
      test(`${largura}, ${quantas} conta(s) pendente(s): principal à esquerda, contas e onde mais foi à direita, o resto embaixo`, async ({ page }) => {
        const demo = estadoDemo();
        const conta = (i: number) => ({ id: `c${i}`, descricao: `Conta ${i}`, valor: 1000, diaVencimento: 20 + i });
        await semear(page, { ...demo, contas: Array.from({ length: quantas }, (_, i) => conta(i)) });
        await abrir(page, '/', { largura });
        const caixa = async (nome: string) => (await page.getByRole('region', { name: nome }).boundingBox())!;
        const principal = (await page.getByTestId('cartao-principal').boundingBox())!;
        const [vence, onde, painel, ultimos] = [await caixa('Ainda vence este mês'), await caixa('Onde mais foi este mês'), await caixa('Seu mês, dia a dia'), await caixa('Últimos lançamentos')];
        const util = Math.min(page.viewportSize()!.width, 1200) - 64;
        const coluna = (util - 11 * 16) / 12;
        const perto = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
        perto(principal.width, 7 * coluna + 6 * 16);
        for (const c of [vence, onde]) {
          perto(c.width, 5 * coluna + 4 * 16);
          perto(c.x, principal.x + principal.width + 16);
        }
        perto(vence.y, principal.y);
        perto(onde.y, vence.y + vence.height + 16);
        perto(painel.y, Math.max(principal.y + principal.height, onde.y + onde.height) + 16);
        perto(ultimos.y, painel.y + painel.height + 16);
        for (const c of [painel, ultimos]) perto(c.width, util);
        // O principal tem a altura do próprio conteúdo: nem estica, nem abre um vazio entre a régua e o estado.
        const [regua, estado] = [(await page.getByRole('meter').first().boundingBox())!, (await page.getByText('No limite', { exact: true }).or(page.getByText('Folgado', { exact: true })).first().boundingBox())!];
        expect(estado.y - (regua.y + regua.height)).toBeLessThan(80);
        expect(principal.height).toBeLessThan(420);
        // "Registrar gasto" fica à direita do estado.
        expect((await page.getByRole('link', { name: 'Registrar gasto' }).boundingBox())!.x).toBeGreaterThan(estado.x + estado.width);
      });

  for (const largura of ['celular', 'tablet'] as const)
    test(`${largura}: uma coluna, na ordem principal, ainda vence, onde mais foi, seu mês, últimos`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, '/', { largura });
      const blocos = [page.getByTestId('cartao-principal'), ...['Ainda vence este mês', 'Onde mais foi este mês', 'Seu mês, dia a dia', 'Últimos lançamentos'].map((name) => page.getByRole('region', { name }))];
      let fim = 0;
      for (const b of blocos) {
        const c = (await b.boundingBox())!;
        expect(c.y).toBeGreaterThanOrEqual(fim);
        if (largura === 'celular') expect([c.x, c.width]).toEqual([16, 390 - 32]);
        fim = c.y + c.height;
      }
    });

  const grandes: [string, Estado][] = [
    // 17 dias a partir de 15/12: 1.234,56 por dia.
    ['R$ 1.234,56', { ajuste: { valor: 123_456 * 17, definidoEm: ANTES }, contas: [], lancamentos: [] }],
    ['cota de 5 dígitos', { ajuste: { valor: 40_000_000, definidoEm: ANTES }, contas: [], lancamentos: [] }],
    ['dígitos largos, R$ 888,88', { ajuste: { valor: 88_888 * 17, definidoEm: ANTES }, contas: [], lancamentos: [] }],
    ['faltam seis dígitos', {
      ajuste: { valor: 10_000, definidoEm: ANTES },
      contas: [{ id: 'c', descricao: 'Aluguel', valor: 99_999_999, diaVencimento: 20 }],
      lancamentos: [],
    }],
    ['contas passam do saldo', {
      ajuste: { valor: 10_000, definidoEm: ANTES },
      contas: [{ id: 'c', descricao: 'Aluguel', valor: 331_000, diaVencimento: 20 }],
      lancamentos: [],
    }],
  ];
  for (const [nome, estado] of grandes)
    for (const largura of [{ width: 360, height: 740 }, { width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }])
      test(`${largura.width}: número herói grande cabe no cartão (${nome})`, async ({ page }) => {
        await semear(page, estado);
        await abrir(page, '/', { largura });
        await semScrollHorizontal(page);
        const coluna = (await page.getByTestId('cartao-principal').boundingBox())!;
        const numero = (await page.getByTestId('numero-valor').boundingBox())!;
        expect(numero.x + numero.width).toBeLessThanOrEqual(coluna.x + coluna.width - 24 + 1);
        expect(numero.height).toBeGreaterThan(40);
      });
});

for (const largura of ['celular', 'tablet', 'notebook', 'desktop'] as const)
  test(`${largura}: aviso de demo alinhado ao conteúdo`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/', { largura });
    const aviso = (await page.getByText('Você está vendo dados de exemplo').boundingBox())!;
    const h1 = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    // O <p> do aviso começa no ícone, que deve alinhar com o título da tela.
    expect(Math.abs(aviso.x - h1.x)).toBeLessThanOrEqual(2);
  });

const caixaDe = async (loc: ReturnType<Page['locator']>) => (await loc.boundingBox())!;

for (const largura of ['notebook', 'desktop'] as const) {
  test(`${largura}: Lançamentos com formulário à esquerda e histórico à direita`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/lancamentos', { largura });
    const form = await caixaDe(page.locator('main form'));
    const historico = await caixaDe(page.getByRole('region', { name: 'Histórico' }));
    const h1 = await caixaDe(page.getByRole('heading', { level: 1 }));
    // A grade do Início: 5 e 7 colunas de 12, 16px entre os blocos, os dois cartões na mesma altura.
    expect(historico.x - (form.x + form.width)).toBeCloseTo(16, 0);
    expect((form.width + 16) / (historico.width + 16)).toBeCloseTo(5 / 7, 2);
    expect(form.width + 16 + historico.width).toBeCloseTo(Math.min(1200, page.viewportSize()!.width) - 64, 0);
    expect(Math.abs(form.x - h1.x)).toBeLessThanOrEqual(1);
    expect(historico.y).toBe(form.y);
    await semScrollHorizontal(page);
  });

  test(`${largura}: Ajustes com saldo e contas à esquerda, categorias e CSV à direita`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/ajustes', { largura });
    const h1 = await caixaDe(page.getByRole('heading', { level: 1 }));
    // O título de cada seção fica dentro do cartão: quem alinha com o título da tela é o cartão.
    const cartaoDe = (name: string) => caixaDe(page.getByRole('region', { name, exact: true }));
    const [saldo, contas, categorias, csv] = [await cartaoDe('Saldo'), await cartaoDe('Contas fixas'), await cartaoDe('Categorias'), await cartaoDe('Seus dados (CSV)')];
    expect(Math.abs(saldo.x - h1.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(contas.x - h1.x)).toBeLessThanOrEqual(1);
    expect(csv.x).toBeGreaterThanOrEqual(saldo.x + saldo.width);
    expect(Math.abs(categorias.x - csv.x)).toBeLessThanOrEqual(1);
    // Categorias abre a coluna da direita, na altura do Saldo; o CSV vem depois.
    expect(categorias.y).toBe(saldo.y);
    expect(csv.y).toBeGreaterThan(categorias.y);
    await semScrollHorizontal(page);
  });
}

test.describe('descrição longa (80 caracteres sem espaço) quebra a linha em 1024', () => {
  const longa = 'Supermercado'.repeat(7).slice(0, 80);
  for (const rota of ['/lancamentos', '/'])
    test(rota, async ({ page }) => {
      const demo = estadoDemo();
      demo.lancamentos = [
        { id: 'longo', tipo: 'gasto', valor: 1234, data: '2026-12-15', descricao: longa, criadoEm: AGORA.toISOString() },
        ...demo.lancamentos!,
      ];
      await semear(page, demo);
      await abrir(page, rota, { largura: 'notebook' });
      await semScrollHorizontal(page);
      const texto = page.getByText(longa, { exact: true }).first();
      await expect(texto).toBeVisible();
      // Inteira, sem reticências: quebra em mais de uma linha dentro da coluna.
      const corte = await texto.evaluate((e) => e.scrollWidth - e.clientWidth);
      expect(corte).toBeLessThanOrEqual(0);
      // No Início, a partir de 1024px, "Últimos lançamentos" ocupa a largura toda, e 80 caracteres cabem numa linha.
      if (rota === '/lancamentos') expect((await caixaDe(texto)).height).toBeGreaterThan(30);
    });
});

test.describe('toast de desfazer', () => {
  const toast = (page: Page) => page.getByRole('status', { name: 'Aviso' }).locator('> div');
  for (const [width, height] of [[1024, 768], [1366, 700], [1440, 900]])
    test(`${width} x ${height}: na borda direita do conteúdo, perto da borda de baixo, sem encostar no formulário`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, '/lancamentos', { largura: { width, height } });
      await page.getByRole('button', { name: /^Remover / }).first().click();
      await expect(toast(page)).toContainText('removido');
      const t = await caixaDe(toast(page));
      expect(height - (t.y + t.height)).toBeCloseTo(32, 0);
      expect(t.width).toBeCloseTo(448, 0);
      const historico = await caixaDe(page.getByRole('region', { name: 'Histórico' }));
      expect(t.x + t.width).toBeCloseTo(historico.x + historico.width, 0);
      const form = await caixaDe(page.locator('main form'));
      expect(t.x).toBeGreaterThan(form.x + form.width);
    });
  test('celular: continua acima da pílula de navegação', async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/lancamentos', { largura: 'celular' });
    await page.getByRole('button', { name: /^Remover / }).first().click();
    await expect(toast(page)).toContainText('removido');
    const t = await caixaDe(toast(page));
    const nav = await caixaDe(page.getByRole('navigation', { name: 'Principal' }));
    expect(t.y + t.height).toBeLessThanOrEqual(nav.y);
  });
});

test.describe('aviso de exclusão de categoria aparece inteiro', () => {
  for (const largura of ['celular', 'notebook', 'desktop'] as const)
    test(largura, async ({ page }) => {
      await semear(page, demoComCategoriaLonga());
      await abrir(page, '/ajustes', { largura });
      await page.getByRole('button', { name: `Editar ${CATEGORIA_LONGA}` }).click();
      await page.getByRole('button', { name: 'Excluir categoria' }).click();
      const aviso = page.getByRole('status', { name: 'Aviso' });
      const texto = aviso.getByText(/excluída/);
      await expect(texto).toBeVisible();
      const corte = await texto.evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]);
      expect(Math.max(...corte)).toBeLessThanOrEqual(0);
      if (largura === 'celular') {
        const t = await caixaDe(aviso.locator('> div'));
        const nav = await caixaDe(page.getByRole('navigation', { name: 'Principal' }));
        expect(t.y + t.height).toBeLessThanOrEqual(nav.y);
      }
    });
});

test.describe('telas de coluna única no desktop', () => {
  test('primeiro saldo: até 640px, centrado na janela', async ({ page }) => {
    await abrir(page, '/', { largura: 'desktop' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const main = await caixaDe(page.getByRole('main'));
    expect(main.width).toBeLessThanOrEqual(640);
    expect(Math.abs(main.x + main.width / 2 - 720)).toBeLessThanOrEqual(2);
  });
  test('erro de armazenamento: até 560px, centrado na janela (não há navegação)', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('grana:v1', '{não é json'));
    await abrir(page, '/', { largura: 'desktop' });
    await expect(page.getByRole('heading', { name: /Não conseguimos acessar/ })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
    const main = await caixaDe(page.getByRole('main'));
    expect(main.width).toBeLessThanOrEqual(560);
    expect(Math.abs(main.x + main.width / 2 - 720)).toBeLessThanOrEqual(2);
  });
});

for (const rota of ['/lancamentos', '/ajustes'])
  test(`desktop: aviso de demo alinhado ao cabeçalho em ${rota}`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, rota, { largura: 'desktop' });
    const aviso = await caixaDe(page.getByText('Você está vendo dados de exemplo'));
    const marca = await caixaDe(page.getByText('grana', { exact: true }));
    expect(Math.abs(aviso.x - marca.x)).toBeLessThanOrEqual(2);
  });

test.describe('conta fixa com nome longo (80 caracteres sem espaço) quebra a linha', () => {
  const longa = 'Supermercado'.repeat(7).slice(0, 80);
  for (const rota of ['/', '/ajustes'])
    for (const largura of ['celular', 'notebook'] as const)
      test(`${rota} em ${largura}`, async ({ page }) => {
        const demo = estadoDemo();
        demo.contas = [{ id: 'longa', descricao: longa, valor: 5000, diaVencimento: 28 }, ...demo.contas!];
        await semear(page, demo);
        await abrir(page, rota, { largura });
        await semScrollHorizontal(page);
        const texto = page.getByText(longa, { exact: true }).first();
        const t = await caixaDe(texto);
        const cartao = await caixaDe(page.locator('ul').filter({ has: texto }));
        expect(t.x + t.width).toBeLessThanOrEqual(cartao.x + cartao.width);
      });
});

/** 24 caracteres, o limite: o pior caso de nome de categoria (Review Focus 3). */
const CATEGORIA_LONGA = 'Manutenção da bicicleta!';

function demoComCategoriaLonga(): Estado {
  const demo = estadoDemo();
  demo.categorias = [{ id: 'longa', nome: CATEGORIA_LONGA, icone: 'bicicleta', cor: 'oliva' }, ...(demo.categorias ?? CATEGORIAS_INICIAIS)];
  demo.lancamentos = [
    { id: 'cat-longa', tipo: 'gasto', valor: 9990, data: '2026-12-15', descricao: 'Câmara de ar', criadoEm: AGORA.toISOString(), categoriaId: 'longa' },
    ...demo.lancamentos!,
  ];
  return demo;
}

test.describe('categoria no registro e no histórico', () => {
  for (const largura of ['celular', 'notebook'] as const)
    test(`${largura}: opções com 44px ou mais, nome de 24 caracteres sem rolagem horizontal`, async ({ page }) => {
      await semear(page, demoComCategoriaLonga());
      await abrir(page, '/lancamentos', { largura });
      await semScrollHorizontal(page);
      const grupo = page.getByRole('radiogroup', { name: 'Categoria' });
      const opcoes = grupo.locator('label');
      expect(await opcoes.count()).toBe(9);
      const form = await caixaDe(page.locator('form'));
      for (const opcao of await opcoes.all()) {
        const c = await caixaDe(opcao);
        expect(c.height).toBeGreaterThanOrEqual(44);
        expect(c.x + c.width).toBeLessThanOrEqual(form.x + form.width);
      }
      const noHistorico = page.getByRole('region', { name: 'Histórico' }).getByText(CATEGORIA_LONGA);
      await expect(noHistorico).toBeVisible();
      const lista = await caixaDe(page.getByRole('region', { name: 'Histórico' }).getByRole('list').first());
      const t = await caixaDe(noHistorico);
      expect(t.x + t.width).toBeLessThanOrEqual(lista.x + lista.width);
    });
});


test.describe('Onde mais foi este mês no Início', () => {
  for (const largura of ['notebook', 'desktop'] as const)
    test(`${largura}: à direita do cartão principal, embaixo de "Ainda vence"`, async ({ page }) => {
      await semear(page, demoComCategoriaLonga());
      await abrir(page, '/', { largura });
      await semScrollHorizontal(page);
      const principal = await caixaDe(page.getByTestId('cartao-principal'));
      const secao = await caixaDe(page.getByRole('heading', { name: 'Onde mais foi este mês' }));
      const registrar = await caixaDe(page.getByRole('link', { name: 'Registrar gasto' }));
      expect(secao.x).toBeGreaterThan(registrar.x + registrar.width);
      const contas = await caixaDe(page.getByRole('heading', { name: 'Ainda vence este mês' }));
      expect(contas.x).toBe(secao.x);
      expect(contas.y - principal.y).toBeLessThanOrEqual(32);
      expect(secao.y).toBeGreaterThan(contas.y);
    });

  test('celular: depois de "Registrar gasto"; nome de 24 caracteres sem rolagem horizontal', async ({ page }) => {
    const demo = demoComCategoriaLonga();
    demo.lancamentos = demo.lancamentos!.map((l) => (l.id === 'cat-longa' ? { ...l, valor: 99999 } : l));
    await semear(page, demo);
    await abrir(page, '/', { largura: 'celular' });
    await semScrollHorizontal(page);
    const registrar = await caixaDe(page.getByRole('link', { name: 'Registrar gasto' }));
    const secao = await caixaDe(page.getByRole('heading', { name: 'Onde mais foi este mês' }));
    expect(secao.y).toBeGreaterThan(registrar.y + registrar.height);
    const nome = page.getByRole('region', { name: 'Onde mais foi este mês' }).getByText(CATEGORIA_LONGA);
    const lista = await caixaDe(page.getByRole('region', { name: 'Onde mais foi este mês' }).getByRole('list'));
    const t = await caixaDe(nome);
    expect(t.x + t.width).toBeLessThanOrEqual(lista.x + lista.width);
  });
});

test.describe('celular: a pílula de navegação não esconde o fim do conteúdo', () => {
  for (const rota of ['/', '/lancamentos', '/ajustes'])
    test(rota, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, rota, { largura: 'celular' });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const barra = await page.getByRole('navigation').last().boundingBox();
      // Último elemento com conteúdo visível dentro do main, depois de rolar até o fim.
      const fundoDoConteudo = await page.evaluate(() => {
        const visiveis = [...document.querySelectorAll('main *')].filter((e) => {
          const r = e.getBoundingClientRect();
          return r.height > 0 && r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.sr-only');
        });
        return Math.max(...visiveis.map((e) => e.getBoundingClientRect().bottom));
      });
      expect(fundoDoConteudo).toBeLessThanOrEqual(barra!.y);
    });
});

test.describe('Ajustes › Categorias', () => {
  for (const largura of ['celular', 'notebook'] as const)
    test(`${largura}: formulário de nova categoria com toques de 44px, sem rolagem horizontal`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, '/ajustes', { largura });
      await page.getByRole('button', { name: 'Nova categoria' }).click();
      await expect(page.getByLabel('Nome')).toBeFocused();
      await semScrollHorizontal(page);
      const opcoes = page.getByRole('region', { name: 'Categorias' }).getByRole('radiogroup').locator('label');
      expect(await opcoes.count()).toBe(24 + 5);
      for (const o of await opcoes.all()) {
        const c = await caixaDe(o);
        expect(c.height).toBeGreaterThanOrEqual(44);
        expect(c.width).toBeGreaterThanOrEqual(44);
      }
    });
});

test.describe('linha de lançamento: a data fica no título do dia', () => {
  for (const [rota, cartao] of [['/lancamentos', 'Histórico'], ['/', 'Últimos lançamentos']] as const)
    test(`1024 em ${rota}: sem data nem "·" na linha, e o valor não quebra`, async ({ page }) => {
      await semear(page, demoComCategoriaLonga());
      await abrir(page, rota, { largura: 'notebook' });
      const regiao = page.getByRole('region', { name: cartao });
      await expect(regiao.getByRole('heading', { level: 3 }).first()).toHaveText('Hoje, 15/12');
      const linhas = regiao.getByRole('listitem');
      expect(await linhas.count()).toBeGreaterThan(0);
      for (const texto of await linhas.allInnerTexts()) expect(texto).not.toMatch(/·|\d\d\/\d\d/);
      for (const valor of await regiao.locator('li .valor').all()) expect((await caixaDe(valor)).height).toBeLessThan(30);
    });
});

for (const largura of ['celular', 'notebook'] as const)
  test(`${largura}: a sugestão aparece sem mover o formulário nem deixar vão`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/lancamentos', { largura });
    const grupo = page.getByRole('radiogroup', { name: 'Categoria' });
    const campoData = page.getByLabel('Data');
    const antes = await caixaDe(campoData);
    const ultima = await caixaDe(grupo.locator('label').last());
    expect(antes.y - (ultima.y + ultima.height)).toBeLessThanOrEqual(24);
    await page.getByLabel('Descrição').fill('Ônibus');
    await expect(page.getByText('Sugerida: Transporte', { exact: true })).toBeVisible();
    expect((await caixaDe(campoData)).y).toBe(antes.y);
  });

test.describe('foco do teclado visível', () => {
  for (const largura of ['celular', 'notebook', 'desktop'] as const)
    test(`${largura}: o anel da navegação cabe na janela`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, '/', { largura });
      // Pular para o conteúdo e, no aviso de exemplo acima do cabeçalho, "Começar com meus dados".
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      for (const nome of ['Início', 'Lançamentos', 'Ajustes']) {
        await page.keyboard.press('Tab');
        const link = page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: nome });
        await expect(link).toBeFocused();
        const fora = await link.evaluate((e) => {
          const s = getComputedStyle(e);
          const anel = parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset);
          const b = e.getBoundingClientRect();
          return Math.max(anel - b.left, b.bottom + anel - innerHeight, b.right + anel - innerWidth, anel - b.top);
        });
        expect(fora).toBeLessThanOrEqual(0);
      }
    });

  for (const rota of ['/', '/ajustes'])
    test(`celular em ${rota}: o foco não fica atrás da pílula de navegação`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, rota, { largura: 'celular' });
      const cobertos: string[] = [];
      for (let i = 0; i < 24; i++) {
        await page.keyboard.press('Tab');
        const coberto = await page.evaluate(() => {
          const e = document.activeElement!;
          if (!e.closest('main')) return null;
          const barra = document.querySelector('nav')!.getBoundingClientRect();
          return e.getBoundingClientRect().bottom > barra.top ? (e.getAttribute('aria-label') ?? e.textContent) : null;
        });
        if (coberto) cobertos.push(coberto);
      }
      expect(cobertos).toEqual([]);
    });
});

test('cada tela tem o próprio título de página', async ({ page }) => {
  await semear(page, estadoDemo());
  for (const [rota, titulo] of [['/', 'grana.app'], ['/lancamentos', 'Lançamentos | grana.app'], ['/ajustes', 'Ajustes | grana.app']]) {
    await abrir(page, rota, { largura: 'celular' });
    await expect(page).toHaveTitle(titulo);
  }
});

test('notebook: filtro com nome de 24 caracteres cabe, com o link alinhado ao título', async ({ page }) => {
  await semear(page, demoComCategoriaLonga());
  await abrir(page, '/lancamentos?categoria=longa', { largura: 'notebook' });
  await semScrollHorizontal(page);
  const titulo = await caixaDe(page.getByRole('heading', { name: 'Histórico' }));
  const link = page.getByRole('link', { name: 'Ver todos os lançamentos' });
  const texto = (await caixaDe(link)).x + (await link.evaluate((e) => parseFloat(getComputedStyle(e).paddingLeft)));
  expect(Math.abs(texto - titulo.x)).toBeLessThanOrEqual(1);
});

test.describe('Início em 360px', () => {
  for (const [nome, estado] of [['no limite', estadoDemo], ['apertado', () => demoRegua('apertado')], ['cota estourada', demoCotaEstourada]] as const)
    test(`${nome}: sem rolagem horizontal, toques de 44px no cartão principal`, async ({ page }) => {
      await semear(page, estado());
      await abrir(page, '/', { largura: { width: 360, height: 740 } });
      await semScrollHorizontal(page);
      for (const a of await page.getByTestId('cartao-principal').getByRole('link').all()) expect((await caixaDe(a)).height).toBeGreaterThanOrEqual(44);
    });
});

test.describe('estado apertado: "Registrar gasto" antes do aviso', () => {
  for (const largura of [{ width: 390, height: 844 }, { width: 360, height: 740 }])
    test(`${largura.width} × ${largura.height}: botão inteiro acima da pílula, sem rolar`, async ({ page }) => {
      await semear(page, demoRegua('apertado'));
      await abrir(page, '/', { largura });
      const cartao = page.getByTestId('cartao-principal');
      const botao = await caixaDe(cartao.getByRole('link', { name: 'Registrar gasto' }));
      const pilula = await caixaDe(page.getByRole('navigation', { name: 'Principal' }));
      const aviso = await caixaDe(cartao.getByRole('region', { name: 'Seu fôlego está curto' }));
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      expect(botao.y + botao.height).toBeLessThanOrEqual(pilula.y);
      expect(aviso.y).toBeGreaterThanOrEqual(botao.y + botao.height);
      expect(Math.abs(aviso.width - botao.width)).toBeLessThanOrEqual(1);
    });
  for (const largura of ['notebook', 'desktop'] as const)
    test(`${largura}: botão à direita do estado e aviso embaixo, na largura do cartão`, async ({ page }) => {
      await semear(page, demoRegua('apertado'));
      await abrir(page, '/', { largura });
      const cartao = page.getByTestId('cartao-principal');
      const caixa = await caixaDe(cartao);
      const botao = await caixaDe(cartao.getByRole('link', { name: 'Registrar gasto' }));
      const frase = await caixaDe(cartao.getByText(/^No ritmo atual/));
      const aviso = await caixaDe(cartao.getByRole('region', { name: 'Seu fôlego está curto' }));
      expect(botao.x).toBeGreaterThanOrEqual(frase.x + frase.width);
      expect(botao.y).toBeLessThan(frase.y + frase.height);
      expect(aviso.y).toBeGreaterThanOrEqual(botao.y + botao.height);
      expect(Math.abs(aviso.width - (caixa.width - 48))).toBeLessThanOrEqual(1);
    });
});

test('foco do teclado no cartão principal: anel na cor do número do bloco', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'celular' });
  await page.keyboard.press('Tab');
  const botao = page.getByRole('link', { name: 'Registrar gasto' });
  await botao.focus();
  await expect(botao).toHaveCSS('outline-color', 'rgb(207, 242, 90)');
  await expect(botao).toHaveCSS('outline-width', '3px');
});
