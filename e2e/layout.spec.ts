import { expect, test, type Page } from '@playwright/test';
import { abrir, AGORA, estadoDemo, semear, type Estado } from './apoio';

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
      // A coluna da direita começa no alto, ao lado do título, não abaixo do número.
      const h1 = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
      expect(Math.abs(contas.y - h1.y)).toBeLessThanOrEqual(16);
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
