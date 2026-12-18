import { expect, test, type Page } from '@playwright/test';
import { abrir, AGORA, estadoDemo, semear, type Estado } from './apoio';
import { CATEGORIAS_INICIAIS } from '../src/lib/categorias/catalogo';

const semScrollHorizontal = async (page: Page) => {
  const [scroll, largo] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(scroll).toBeLessThanOrEqual(largo);
};
const ANTES = new Date(AGORA.getTime() - 3600_000).toISOString();

test.describe('Início', () => {
  for (const [largura, coluna] of [['notebook', 480], ['desktop', 560]] as const)
    test(`${largura}: número e régua na coluna-âncora (${coluna}px), listas à direita`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, '/', { largura });
      const regua = (await page.getByRole('meter').boundingBox())!;
      const contas = (await page.getByRole('heading', { name: 'Ainda vence este mês' }).boundingBox())!;
      const ultimos = (await page.getByRole('heading', { name: 'Últimos lançamentos' }).boundingBox())!;
      expect(regua.width).toBeGreaterThan(coluna - 12);
      expect(regua.width).toBeLessThanOrEqual(coluna);
      expect(regua.x + regua.width).toBeLessThanOrEqual(contas.x);
      expect(Math.abs(ultimos.x - contas.x)).toBeLessThanOrEqual(1);
      // A coluna da direita começa no alto, ao lado do título, não abaixo do número (Fase 3: com "Onde mais foi").
      const h1 = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
      const primeira = (await page.getByRole('heading', { name: 'Onde mais foi este mês' }).boundingBox())!;
      expect(Math.abs(primeira.y - h1.y)).toBeLessThanOrEqual(16);
      expect(Math.abs(primeira.x - contas.x)).toBeLessThanOrEqual(1);
    });

  for (const largura of ['celular', 'tablet'] as const)
    test(`${largura}: "Últimos lançamentos" não aparece`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, '/', { largura });
      await expect(page.getByRole('heading', { name: 'Últimos lançamentos' })).toBeHidden();
    });

  const grandes: [string, Estado][] = [
    ['cota de 5 dígitos', { ajuste: { valor: 40_000_000, definidoEm: ANTES }, contas: [], lancamentos: [] }],
    ['contas passam do saldo', {
      ajuste: { valor: 10_000, definidoEm: ANTES },
      contas: [{ id: 'c', descricao: 'Aluguel', valor: 331_000, diaVencimento: 20 }],
      lancamentos: [],
    }],
  ];
  for (const [nome, estado] of grandes)
    for (const largura of ['notebook', 'desktop'] as const)
      test(`${largura}: número herói grande cabe na coluna (${nome})`, async ({ page }) => {
        await semear(page, estado);
        await abrir(page, '/', { largura });
        await semScrollHorizontal(page);
        // Sem histórico não há régua; o botão "Registrar gasto" ocupa a largura toda da coluna-âncora.
        const coluna = (await page.getByRole('link', { name: 'Registrar gasto' }).boundingBox())!;
        const numero = (await page.getByTestId('numero-valor').boundingBox())!;
        expect(numero.x + numero.width).toBeLessThanOrEqual(coluna.x + coluna.width + 1);
      });
});

for (const largura of ['tablet', 'notebook', 'desktop'] as const)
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
    const historico = await caixaDe(page.getByRole('heading', { name: 'Histórico' }));
    const h1 = await caixaDe(page.getByRole('heading', { level: 1 }));
    expect(form.x + form.width).toBeLessThanOrEqual(historico.x);
    expect(Math.abs(form.x - h1.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(historico.y - h1.y)).toBeLessThanOrEqual(16);
    await semScrollHorizontal(page);
  });

  test(`${largura}: Ajustes com saldo e contas à esquerda, categorias e CSV à direita`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/ajustes', { largura });
    const h1 = await caixaDe(page.getByRole('heading', { level: 1 }));
    const saldo = await caixaDe(page.getByRole('heading', { name: 'Saldo', exact: true }));
    const contas = await caixaDe(page.getByRole('heading', { name: 'Contas fixas' }));
    const csv = await caixaDe(page.getByRole('heading', { name: 'Seus dados (CSV)' }));
    const cartaoSaldo = await caixaDe(page.locator('section[aria-labelledby="secao-saldo"] form'));
    expect(Math.abs(saldo.x - h1.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(contas.x - h1.x)).toBeLessThanOrEqual(1);
    const categorias = await caixaDe(page.getByRole('heading', { name: 'Categorias' }));
    expect(csv.x).toBeGreaterThanOrEqual(cartaoSaldo.x + cartaoSaldo.width);
    expect(Math.abs(categorias.x - csv.x)).toBeLessThanOrEqual(1);
    // Fase 3: Categorias abre a coluna da direita, alinhada ao título; o CSV vem depois.
    expect(Math.abs(categorias.y - h1.y)).toBeLessThanOrEqual(16);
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
      expect((await caixaDe(texto)).height).toBeGreaterThan(30);
    });
});

test.describe('toast de desfazer', () => {
  const toast = (page: Page) => page.getByRole('status', { name: 'Aviso' }).locator('> div');
  test('notebook: fica na área de conteúdo, fora do trilho', async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/lancamentos', { largura: 'notebook' });
    await page.getByRole('button', { name: /^Remover / }).first().click();
    await expect(toast(page)).toContainText('removido');
    const t = await caixaDe(toast(page));
    expect(t.x).toBeGreaterThanOrEqual(96);
    expect(t.y + t.height).toBeLessThanOrEqual(768 - 24);
    // Centrado na área de conteúdo (à direita do trilho), não na janela.
    expect(Math.abs(t.x + t.width / 2 - (96 + (1024 - 96) / 2))).toBeLessThanOrEqual(2);
  });
  test('celular: continua acima da barra inferior', async ({ page }) => {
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
  test('primeiro saldo: até 560px, centrado na área de conteúdo', async ({ page }) => {
    await abrir(page, '/', { largura: 'desktop' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const main = await caixaDe(page.getByRole('main'));
    expect(main.width).toBeLessThanOrEqual(560);
    expect(Math.abs(main.x + main.width / 2 - (248 + (1440 - 248) / 2))).toBeLessThanOrEqual(2);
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
  test(`desktop: aviso de demo alinhado ao conteúdo em ${rota}`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, rota, { largura: 'desktop' });
    const aviso = await caixaDe(page.getByText('Você está vendo dados de exemplo'));
    const h1 = await caixaDe(page.getByRole('heading', { level: 1 }));
    expect(Math.abs(aviso.x - h1.x)).toBeLessThanOrEqual(2);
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
      const noHistorico = page.getByRole('list', { name: 'Histórico' }).getByText(CATEGORIA_LONGA);
      await expect(noHistorico).toBeVisible();
      const lista = await caixaDe(page.getByRole('list', { name: 'Histórico' }));
      const t = await caixaDe(noHistorico);
      expect(t.x + t.width).toBeLessThanOrEqual(lista.x + lista.width);
    });
});


test.describe('Onde mais foi este mês no Início', () => {
  for (const largura of ['notebook', 'desktop'] as const)
    test(`${largura}: primeira seção da coluna da direita, alinhada ao título`, async ({ page }) => {
      await semear(page, demoComCategoriaLonga());
      await abrir(page, '/', { largura });
      await semScrollHorizontal(page);
      const h1 = await caixaDe(page.getByRole('heading', { level: 1 }));
      const secao = await caixaDe(page.getByRole('heading', { name: 'Onde mais foi este mês' }));
      const registrar = await caixaDe(page.getByRole('link', { name: 'Registrar gasto' }));
      expect(secao.x).toBeGreaterThan(registrar.x + registrar.width);
      expect(Math.abs(secao.y - h1.y)).toBeLessThanOrEqual(16);
      const contas = await caixaDe(page.getByRole('heading', { name: 'Ainda vence este mês' }));
      expect(contas.y).toBeGreaterThan(secao.y);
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

test.describe('celular: a barra inferior fixa não esconde o fim do conteúdo', () => {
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

test.describe('linha de lançamento: "Categoria · data"', () => {
  for (const [rota, lista] of [['/lancamentos', 'Histórico'], ['/', 'Últimos lançamentos']] as const)
    test(`1024 em ${rota}: a data não quebra no meio e não sobra "·" solto`, async ({ page }) => {
      await semear(page, demoComCategoriaLonga());
      await abrir(page, rota, { largura: 'notebook' });
      await expect(page.getByRole('heading', { name: lista })).toBeVisible();
      const soltos = await page.getByText('·', { exact: true }).evaluateAll((pontos) =>
        pontos.flatMap((ponto) => {
          const data = ponto.nextElementSibling!.getBoundingClientRect();
          const categoria = ponto.parentElement!.previousElementSibling!.getBoundingClientRect();
          const caixa = ponto.closest('[data-meta]')!.getBoundingClientRect();
          const p = ponto.getBoundingClientRect();
          const mesmaLinha = data.top < categoria.bottom - 4;
          // Na mesma linha o ponto aparece; se a data desceu, ele fica fora da área visível. A data tem uma linha só.
          const certo = data.height < 24 && (mesmaLinha ? p.left >= caixa.left : p.right <= caixa.left + 0.5);
          return certo ? [] : [ponto.parentElement!.parentElement!.textContent];
        }),
      );
      expect(await page.getByText('·', { exact: true }).count()).toBeGreaterThan(0);
      expect(soltos).toEqual([]);
    });
});

for (const largura of ['celular', 'notebook'] as const)
  test(`${largura}: a sugestão aparece sem mover o formulário nem deixar vão`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/lancamentos', { largura });
    const grupo = page.getByRole('radiogroup', { name: 'Categoria' });
    const rotuloData = page.getByText('Data', { exact: true });
    const antes = await caixaDe(rotuloData);
    const ultima = await caixaDe(grupo.locator('label').last());
    expect(antes.y - (ultima.y + ultima.height)).toBeLessThanOrEqual(24);
    await page.getByLabel('Descrição').fill('Ônibus');
    await expect(page.getByText('Sugerida: Transporte', { exact: true })).toBeVisible();
    expect((await caixaDe(rotuloData)).y).toBe(antes.y);
  });

test.describe('foco do teclado visível', () => {
  for (const largura of ['celular', 'notebook', 'desktop'] as const)
    test(`${largura}: o anel da navegação cabe na janela`, async ({ page }) => {
      await semear(page, estadoDemo());
      await abrir(page, '/', { largura });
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
    test(`celular em ${rota}: o foco não fica atrás da barra inferior`, async ({ page }) => {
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
