import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { abrir, estadoDemo, semear } from './apoio';

async function duasAbas(context: BrowserContext, page: Page, rota = '/lancamentos'): Promise<[Page, Page]> {
  await semear(page, { ...estadoDemo(), demo: false });
  await abrir(page, rota, { largura: 'celular' });
  const outra = await context.newPage();
  await abrir(outra, rota, { largura: 'celular' });
  return [page, outra];
}
async function registrar(page: Page, descricao: string) {
  await page.getByLabel('Valor').fill('1,23');
  await page.getByLabel('Descrição').fill(descricao);
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
}
const linha = (page: Page, nome: string) => page.getByRole('button', { name: new RegExp(`^Editar ${nome}`) });

test('um lançamento em cada aba: os dois existem depois de recarregar', async ({ context, page }) => {
  const [a, b] = await duasAbas(context, page);
  await registrar(a, 'Aba A');
  await expect(linha(b, 'Aba A')).toBeVisible();
  await registrar(b, 'Aba B');
  await expect(linha(a, 'Aba B')).toBeVisible();
  for (const p of [a, b]) {
    await p.reload();
    await expect(linha(p, 'Aba A')).toBeVisible();
    await expect(linha(p, 'Aba B')).toBeVisible();
  }
});

test('nenhuma aba regrava o que leu', async ({ context, page }) => {
  const [a, b] = await duasAbas(context, page);
  for (const p of [a, b])
    await p.evaluate(() => {
      const w = window as unknown as { gravacoes: number };
      const original = Storage.prototype.setItem;
      w.gravacoes = 0;
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k === 'grana:v1') w.gravacoes++;
        original.call(this, k, v);
      };
    });
  await registrar(a, 'Aba A');
  await expect(linha(b, 'Aba A')).toBeVisible();
  await b.waitForTimeout(500);
  const gravacoes = (p: Page) => p.evaluate(() => (window as unknown as { gravacoes: number }).gravacoes);
  expect([await gravacoes(a), await gravacoes(b)]).toEqual([1, 0]);
});

test('texto digitado fica; o item em edição removido na outra aba fecha com aviso', async ({ context, page }) => {
  const [a, b] = await duasAbas(context, page);
  await registrar(a, 'Vai sair');
  await b.getByLabel('Descrição').fill('Ainda digitando');
  await linha(b, 'Vai sair').click();
  await a.getByRole('button', { name: /^Remover Vai sair/ }).click();
  await expect(b.getByText('Este lançamento não existe mais. Ele pode ter sido removido em outra aba.')).toBeVisible();
  await expect(b.getByRole('form', { name: /^Editar/ })).toHaveCount(0);
  await expect(b.getByLabel('Descrição')).toHaveValue('Ainda digitando');
});

test('a outra aba restaura uma cópia: o "Desfazer" daqui fecha, para não misturar um item antigo', async ({ context, page }) => {
  const [a, b] = await duasAbas(context, page, '/ajustes');
  const [arquivo] = await Promise.all([b.waitForEvent('download'), b.getByRole('button', { name: 'Baixar cópia', exact: true }).click()]);
  await b.getByLabel('Restaurar cópia').setInputFiles(await arquivo.path());
  await a.getByRole('button', { name: 'Editar Celular' }).click();
  await a.getByRole('button', { name: 'Excluir conta' }).click();
  await expect(a.getByText('"Celular" excluída')).toBeVisible();
  await b.getByRole('button', { name: 'Restaurar esta cópia' }).click();
  await expect(a.getByText('"Celular" excluída')).toHaveCount(0);
  await expect(a.getByRole('button', { name: 'Editar Celular' })).toBeVisible();
  await expect(b.getByRole('button', { name: 'Desfazer' })).toBeVisible();
});
