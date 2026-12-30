import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { abrir, encher, estadoDemo, fonte200, semear, type Estado } from './apoio';

/** Uma pessoa com tudo: metas com alvo e pulo, pagamento atrasado, data mudada, vínculo com categoria excluída. */
function completo(): Estado {
  const demo = estadoDemo();
  return {
    ...demo,
    demo: false,
    metas: [{ id: 'viagem', nome: 'Viagem', valorMensal: 15000, alvo: 300000, pulados: ['2026-11'] }],
    lancamentos: [
      ...demo.lancamentos,
      { id: 'x1', tipo: 'gasto', valor: 5000, data: '2026-12-15', descricao: 'Feira 🥕', criadoEm: '2026-12-10T10:00:00-03:00', dataMudouEm: '2026-12-15T10:00:00-03:00', categoriaId: 'excluida' },
      { id: 'x2', tipo: 'gasto', valor: 15000, data: '2026-12-05', descricao: 'Guardar para Viagem', criadoEm: '2026-12-05T10:00:00-03:00', metaId: 'viagem' },
      { id: 'x3', tipo: 'gasto', valor: 700, data: '2026-12-05', descricao: 'Luz', criadoEm: '2026-12-05T10:00:00-03:00', contaFixaId: 'sumiu', mesConta: '2026-11', foraDoSaldo: true },
    ],
  } as Estado;
}
const gravado = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('grana:v1')!).state);
const secao = (page: Page) => page.getByRole('region', { name: 'Cópia de segurança' });
async function baixar(page: Page) {
  const [arquivo] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar cópia', exact: true }).click()]);
  expect(arquivo.suggestedFilename()).toBe('grana-copia-2026-12-15.json');
  return arquivo.path();
}
const numero = async (page: Page) => {
  await abrir(page, '/', { largura: 'celular' });
  return page.getByTestId('numero-valor').textContent();
};

test('baixar, apagar tudo e restaurar: os dados e o número do dia voltam idênticos', async ({ page }) => {
  await semear(page, completo());
  const antes = await numero(page);
  await abrir(page, '/ajustes', { largura: 'celular' });
  const dados = await gravado(page);
  const caminho = await baixar(page);
  await page.evaluate(() => localStorage.removeItem('grana:v1'));
  await abrir(page, '/ajustes', { largura: 'celular' });
  await expect(page.getByText('Saldo atual')).toHaveCount(0);
  await secao(page).getByLabel('Restaurar cópia').setInputFiles(caminho);
  await page.getByRole('button', { name: 'Restaurar esta cópia' }).click();
  await expect(page.getByText('Cópia de 15/12/2026 restaurada.')).toBeVisible();
  const depois = await gravado(page);
  for (const chave of ['ajuste', 'contas', 'metas', 'lancamentos', 'categorias']) expect(depois[chave]).toEqual(dados[chave]);
  expect(await numero(page)).toBe(antes);
});

test('restaurar numa aba com outra aberta: a outra mostra; o Desfazer não apaga o que a outra fez depois', async ({ context, page }) => {
  await semear(page, completo());
  await abrir(page, '/ajustes', { largura: 'celular' });
  const caminho = await baixar(page);
  const outra = await context.newPage();
  await abrir(outra, '/lancamentos', { largura: 'celular' });
  await secao(page).getByLabel('Restaurar cópia').setInputFiles(caminho);
  await page.getByRole('button', { name: 'Restaurar esta cópia' }).click();
  await expect(page.getByRole('button', { name: 'Desfazer' })).toBeVisible();
  await outra.getByLabel('Valor').fill('9,99');
  await outra.getByLabel('Descrição').fill('Depois');
  await outra.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByText('Os dados mudaram depois disso, então não dá mais para desfazer.')).toBeVisible();
  expect((await gravado(page)).lancamentos.at(-1).descricao).toBe('Depois');
});

test('pelo teclado: escolher, comparar, cancelar e restaurar', async ({ page }) => {
  await semear(page, completo());
  await abrir(page, '/ajustes', { largura: 'celular' });
  const caminho = await baixar(page);
  const campo = secao(page).getByLabel('Restaurar cópia');
  await page.getByRole('button', { name: 'Baixar cópia', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(campo).toBeFocused();
  await campo.setInputFiles(caminho);
  await expect(page.getByRole('heading', { name: 'Restaurar a cópia de 15/12/2026?' })).toBeFocused();
  for (const nome of ['Baixar cópia do que está aqui', 'Restaurar esta cópia', 'Cancelar']) {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: nome, exact: true })).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(campo).toBeFocused();
});

for (const cena of ['parado', 'revisando', 'recusado'] as const)
  for (const tema of ['light', 'dark'] as const)
    test(`axe e fonte a 200%: Cópia de segurança, ${cena} (${tema})`, async ({ page }) => {
      if (tema === 'light') await fonte200(page);
      await semear(page, completo());
      await abrir(page, '/ajustes', { largura: { width: 360, height: 740 }, tema });
      if (cena !== 'parado') {
        const texto = readFileSync(await baixar(page), 'utf8');
        const buffer = Buffer.from(cena === 'recusado' ? texto.replace(/"2026-12-05"/, '"2026-02-31"') : texto);
        await secao(page).getByLabel('Restaurar cópia').setInputFiles({ name: 'grana-copia.json', mimeType: 'application/json', buffer });
        await expect(page.getByText(cena === 'recusado' ? /uma data que não existe \(31\/02\/2026\)/ : 'A cópia substitui tudo')).toBeVisible();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
    });

test('dados ilegíveis: baixar o conteúdo bruto e restaurar uma cópia ali mesmo', async ({ page }) => {
  await semear(page, completo());
  const antes = await numero(page);
  await abrir(page, '/ajustes', { largura: 'celular' });
  const caminho = await baixar(page);
  const RUIM = '{"state":{"ajuste":{"valor":30';
  await page.evaluate((t) => localStorage.setItem('grana:v1', t), RUIM);
  await page.reload();
  const [bruto] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar os dados com problema' }).click()]);
  expect(bruto.suggestedFilename()).toBe('grana-dados-com-problema-2026-12-15.txt');
  expect(readFileSync(await bruto.path(), 'utf8')).toBe(RUIM);
  await page.getByLabel('Restaurar cópia').setInputFiles(caminho);
  await page.getByRole('button', { name: 'Restaurar esta cópia' }).press('Enter');
  await expect(page.locator('#conteudo')).toBeFocused();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  expect(await numero(page)).toBe(antes);
});

for (const tema of ['light', 'dark'] as const)
  test(`axe e fonte a 200%: dados ilegíveis, com a confirmação aberta (${tema})`, async ({ page }) => {
    if (tema === 'light') await fonte200(page);
    await page.addInitScript(() => localStorage.setItem('grana:v1', '{"state"'));
    await abrir(page, '/', { largura: { width: 360, height: 740 }, tema });
    await page.getByRole('button', { name: 'Apagar dados deste navegador' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });

const comDataRuim = (): Estado => {
  const e = completo();
  return { ...e, lancamentos: e.lancamentos.map((l) => (l.id === 'x1' ? { ...l, data: '20266-12-15' } : l)) };
};
const PROBLEMA = /não poderá ser restaurada\. A data de "Feira 🥕", de R\$\s50,00, está errada: 15\/12\/20266\./;

test('data inválida já salva: a cópia avisa qual é; corrigida pelo teclado, baixa e restaura idêntica', async ({ page }) => {
  await semear(page, comDataRuim());
  await abrir(page, '/ajustes', { largura: 'celular' });
  const recusado = await baixar(page);
  await expect(secao(page).getByText(PROBLEMA)).toBeVisible();
  await expect(page.getByText(/Cópia pronta/)).toHaveCount(0);
  await secao(page).getByLabel('Restaurar cópia').setInputFiles(recusado);
  await expect(page.getByText(/uma data que não existe \(15\/12\/20266\)/)).toBeVisible();

  await page.getByRole('link', { name: 'Lançamentos', exact: true }).click();
  await expect(page.getByRole('heading', { name: '15/12/20266' })).toBeVisible();
  await page.getByRole('button', { name: /^Editar Feira/ }).click();
  const form = page.getByRole('form', { name: /^Editar Feira/ });
  const data = form.getByLabel('Data');
  await expect(data).toHaveValue('20266-12-15');
  await data.focus();
  // O Chromium dos testes está em inglês ou português: nos dois, dia e mês vêm antes do ano.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.type('002026');
  await expect(data).toHaveValue('2026-12-15');
  await form.getByRole('button', { name: 'Salvar alterações' }).click();

  await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
  const caminho = await baixar(page);
  await expect(page.getByText(/^Cópia pronta\./)).toBeVisible();
  const dados = await gravado(page);
  await page.evaluate(() => localStorage.removeItem('grana:v1'));
  await abrir(page, '/ajustes', { largura: 'celular' });
  await secao(page).getByLabel('Restaurar cópia').setInputFiles(caminho);
  await page.getByRole('button', { name: 'Restaurar esta cópia' }).click();
  await expect(page.getByText('Cópia de 15/12/2026 restaurada.')).toBeVisible();
  expect((await gravado(page)).lancamentos).toEqual(dados.lancamentos);
});

for (const tema of ['light', 'dark'] as const)
  test(`axe e fonte a 200%: cópia que não poderá ser restaurada, em Ajustes e no aviso de falha (${tema})`, async ({ page }) => {
    if (tema === 'light') await fonte200(page);
    await semear(page, comDataRuim());
    await abrir(page, '/ajustes', { largura: { width: 360, height: 740 }, tema });
    await baixar(page);
    await expect(secao(page).getByText(PROBLEMA)).toBeVisible();
    await encher(page);
    await page.getByRole('link', { name: 'Lançamentos', exact: true }).click();
    await page.getByLabel('Valor').fill('5,00');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    const faixa = page.getByRole('complementary', { name: 'Mudanças não salvas' });
    await Promise.all([page.waitForEvent('download'), faixa.getByRole('button', { name: 'Baixar cópia' }).click()]);
    await expect(faixa.getByText(PROBLEMA)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });
