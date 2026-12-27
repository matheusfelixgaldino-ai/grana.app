import { expect, test, type Page } from '@playwright/test';
import { abrir, coletarErros, estadoDemo, semear } from './apoio';

/** Sair do exemplo sem perder o que a pessoa lançou nele (issue #3). */
async function lancarPao(page: Page) {
  await page.getByLabel('Valor').fill('15,00');
  await page.getByLabel('Descrição').fill('Pão');
  await page.getByRole('button', { name: 'Salvar' }).click();
}

const PRINTS = process.env.PRINTS_SAIDA;

test('"Levar o que é meu": sai do exemplo com o que a pessoa lançou, sem o saldo nem os dados do exemplo', async ({ page }) => {
  const erros = coletarErros(page);
  await semear(page, estadoDemo());
  await abrir(page, '/lancamentos', { largura: 'celular' });
  await lancarPao(page);
  await page.getByRole('button', { name: 'Começar com meus dados' }).click();
  await expect(page.getByText('O que é seu neste exemplo: 1 lançamento.')).toBeFocused();
  if (PRINTS) for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    await page.screenshot({ path: `${PRINTS}/faixa-390-${tema}.png` });
  }
  await page.getByRole('button', { name: 'Levar o que é meu' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeVisible();
  await expect(page.getByLabel('Modo demonstração')).toHaveCount(0);
  await page.getByRole('link', { name: 'Lançamentos' }).first().click();
  await expect(page.getByText('Pão')).toBeVisible();
  const gravado = await page.evaluate(() => JSON.parse(localStorage.getItem('grana:v1')!).state);
  expect(gravado).toMatchObject({ demo: false, ajuste: null, contas: [], origemExemplo: null });
  expect(gravado.lancamentos.map((l: { descricao: string }) => l.descricao)).toEqual(['Pão']);
  expect(erros).toEqual([]);
});

test('"Continuar no exemplo" fecha a escolha; em 1024 a escolha cabe na faixa', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/lancamentos', { largura: 'notebook' });
  await lancarPao(page);
  await page.getByRole('button', { name: 'Começar com meus dados' }).click();
  if (PRINTS) for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    await page.screenshot({ path: `${PRINTS}/faixa-1024-${tema}.png` });
  }
  await page.getByRole('button', { name: 'Continuar no exemplo' }).click();
  await expect(page.getByRole('button', { name: 'Começar com meus dados' })).toBeFocused();
  await expect(page.getByText('Pão')).toBeVisible();
});

test('com o exemplo aberto, /?exemplo só abre o app: o que a pessoa lançou continua lá', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/lancamentos', { largura: 'celular' });
  await lancarPao(page);
  await page.goto('/?exemplo');
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/lancamentos');
  await expect(page.getByText('Pão')).toBeVisible();
});
