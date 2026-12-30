import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, estadoDemo, semear, type Estado, type Tema } from './apoio';

const meu = (): Estado => ({ ...estadoDemo(), demo: false });
const historico = (page: Page) => page.getByRole('region', { name: 'Histórico' });
const primeiraLinha = (page: Page) => historico(page).getByRole('button', { name: /^Editar / }).first();
const form = (page: Page) => page.getByRole('form', { name: /^Editar / });
const semRolagem = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
async function fonte200(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
}

test('pelo teclado: abrir, Escape devolve o foco à linha; salvar em outro dia leva o foco junto', async ({ page }) => {
  await semear(page, meu());
  await abrir(page, '/lancamentos', { largura: 'celular' });
  const nome = (await primeiraLinha(page).getAttribute('aria-label'))!;
  await primeiraLinha(page).press('Enter');
  await expect(form(page).getByLabel('Valor')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: nome, exact: true }).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await form(page).getByLabel('Valor').fill('3,21');
  await form(page).getByLabel('Data').fill('2026-12-10');
  await form(page).getByRole('button', { name: 'Salvar alterações' }).press('Enter');
  const linha = page.getByRole('list', { name: '10/12' }).getByRole('button', { name: /3,21$/ });
  await expect(linha).toBeFocused();
  const [c, pilula] = [(await linha.boundingBox())!, (await page.getByRole('navigation', { name: 'Principal' }).boundingBox())!];
  expect(c.y).toBeGreaterThanOrEqual(0);
  expect(c.y + c.height).toBeLessThanOrEqual(pilula.y);
});

test('sair da vista: a frase aparece junto do título, que recebe o foco', async ({ page }) => {
  await semear(page, meu());
  await abrir(page, '/lancamentos', { largura: 'celular' });
  await primeiraLinha(page).click();
  await form(page).getByLabel('Data').fill('2025-01-10');
  await form(page).getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Lançamento salvo em 10/01/2025. Para ver, toque em "Mostrar mais antigos".')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Histórico' })).toBeFocused();
});

test('pagamento de conta: data no mês que vem é erro no campo Data, com o foco nele, e a edição continua aberta', async ({ page }) => {
  await semear(page, meu());
  await abrir(page, '/lancamentos', { largura: 'celular' });
  await historico(page).getByRole('button', { name: /^Editar Celular/ }).first().click();
  const data = form(page).getByLabel('Data');
  await data.fill('2027-01-01');
  await form(page).getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(data).toBeFocused();
  await expect(data).toHaveAccessibleDescription('Escolha uma data até 31/12: a conta já está marcada como paga');
  await semRolagem(page);
  await data.fill('2026-12-31');
  await form(page).getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByRole('list', { name: '31/12' }).getByRole('button', { name: /^Editar Celular/ })).toBeFocused();
});

test('linha e lixeira: 48px de toque, separadas', async ({ page }) => {
  await semear(page, meu());
  await abrir(page, '/lancamentos', { largura: { width: 360, height: 740 } });
  const [e, r] = [(await primeiraLinha(page).boundingBox())!, (await historico(page).getByRole('button', { name: /^Remover / }).first().boundingBox())!];
  expect(e.height).toBeGreaterThanOrEqual(48);
  expect(r.x).toBeGreaterThanOrEqual(e.x + e.width);
});

for (const largura of ['celular', 'notebook'] as const)
  for (const tema of ['light', 'dark'] as Tema[])
    test(`axe: edição aberta, ${largura} ${tema}`, async ({ page }) => {
      await semear(page, meu());
      await abrir(page, '/lancamentos', { largura, tema });
      await primeiraLinha(page).click();
      await form(page).getByLabel('Valor').fill('');
      await form(page).getByRole('button', { name: 'Salvar alterações' }).click();
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      await semRolagem(page);
    });

test('360px com fonte a 200%: a edição cabe', async ({ page }) => {
  await fonte200(page);
  await semear(page, meu());
  await abrir(page, '/lancamentos', { largura: { width: 360, height: 740 } });
  await semRolagem(page);
  await primeiraLinha(page).click();
  await semRolagem(page);
  const cartao = (await historico(page).boundingBox())!;
  for (const b of await form(page).locator('button, input[type=date]').all()) {
    const c = (await b.boundingBox())!;
    expect(c.x + c.width).toBeLessThanOrEqual(cartao.x + cartao.width);
  }
});

test('ano com 5 dígitos: erro no campo Data, com o foco nele, e a edição continua aberta', async ({ page }) => {
  await semear(page, meu());
  await abrir(page, '/lancamentos', { largura: 'celular' });
  await primeiraLinha(page).click();
  await form(page).getByLabel('Data').fill('20266-12-15');
  await form(page).getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(form(page).getByLabel('Data')).toBeFocused();
  await expect(form(page).getByLabel('Data')).toHaveAccessibleDescription('Confira o ano da data');
  await semRolagem(page);
});
