import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, coletarErros, estadoDemo, HOJE, semear, type Tema } from './apoio';

const LARGURAS = [
  { nome: '390', tamanho: { width: 390, height: 844 } },
  { nome: '1024', tamanho: { width: 1024, height: 768 } },
  { nome: '1440', tamanho: { width: 1440, height: 900 } },
];
const TEMAS: Tema[] = ['light', 'dark'];

const rolagemHorizontal = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
/** O anúncio do leitor de tela (status) traz a frase completa do número, meio segundo depois de digitar. */
const numero = (page: Page) => page.getByRole('status');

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
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /opengraph-image/);
});

test.describe('fonte do navegador a 200%', () => {
  for (const largura of [{ width: 360, height: 780 }, { width: 1440, height: 900 }])
    test(`sem rolagem lateral em ${largura.width}px`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.enable');
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
      await abrir(page, '/sobre', { largura });
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');
      // O pior caso: um valor longo nas duas lacunas (o campo cresce com o texto).
      await page.getByLabel('Quanto você tem hoje, em reais').fill('1.000.000,00');
      await page.getByLabel('Contas que ainda vencem este mês, em reais (opcional)').fill('1.000.000,00');
      expect(await rolagemHorizontal(page)).toBeLessThanOrEqual(0);
    });
});

test('com movimento reduzido, o número não anima', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' }); // abrir() já emula reducedMotion: 'reduce'
  const animacao = await page.locator('.numero-entra').evaluate((e) => getComputedStyle(e).animationName);
  expect(animacao).toBe('none');
});

test('pelo teclado: as lacunas vêm primeiro, depois as ações, com o foco visível', async ({ page }) => {
  await abrir(page, '/sobre', { largura: 'celular' });
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Quanto você tem hoje, em reais')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Contas que ainda vencem este mês, em reais (opcional)')).toBeFocused();
  // O anel fica na pílula inteira (box-shadow), não no texto digitado.
  const anel = await page.locator('.lacuna').nth(1).evaluate((e) => getComputedStyle(e).boxShadow);
  expect(anel).not.toBe('none');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Abrir o app' }).first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Ver com dados de exemplo' }).first()).toBeFocused();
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
