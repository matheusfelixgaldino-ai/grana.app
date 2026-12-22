import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, estadoDemo, HOJE, semear, type Estado, type Tema } from './apoio';
import { gastoNoMes } from '../src/lib/orcamento/calculo';
import { CATEGORIAS_INICIAIS } from '../src/lib/categorias/catalogo';

/** O demo com o orçamento de Comida trocado, para cair no estado pedido (hoje é 15/12: metade do mês). */
function demoCom(estado: 'sem-aviso' | 'indo-rapido' | 'passou'): Estado {
  const demo = estadoDemo();
  const categorias = demo.categorias ?? CATEGORIAS_INICIAIS;
  const gasto = gastoNoMes(demo.lancamentos, categorias, 'comida', HOJE);
  if (estado === 'sem-aviso') return demo;
  const orcamento = estado === 'indo-rapido' ? Math.ceil(gasto / 0.8) : Math.floor(gasto * 0.9);
  return { ...demo, categorias: categorias.map((c) => (c.id === 'comida' ? { ...c, orcamento } : c)) };
}

async function fonteDoUsuario(page: Page, z: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * z), fixed: Math.round(13 * z) } });
}

const ROTA = '/lancamentos?categoria=comida';

test('celular: tocar em Comida no Início leva direto ao orçamento, acima da barra de navegação', async ({ page }) => {
  await semear(page, demoCom('sem-aviso'));
  await abrir(page, '/', { largura: 'celular' });
  await page.getByRole('region', { name: 'Onde mais foi este mês' }).getByRole('link', { name: /^Comida/ }).click();
  await expect(page).toHaveURL(/\/lancamentos\?categoria=comida#historico$/);
  const titulo = page.getByRole('heading', { name: 'Comida em dezembro' });
  await expect(titulo).toBeInViewport();
  const t = (await titulo.boundingBox())!;
  const nav = (await page.getByRole('navigation').last().boundingBox())!;
  expect(t.y + t.height).toBeLessThanOrEqual(nav.y);
});

for (const largura of ['celular', 'notebook'] as const)
  for (const estado of ['sem-aviso', 'passou'] as const)
    test(`${largura}, fonte a 200%, ${estado}: sem rolagem horizontal e com o traço de hoje dentro da barra`, async ({ page }) => {
      await fonteDoUsuario(page, 2);
      await semear(page, demoCom(estado));
      await abrir(page, ROTA, { largura });
      const [scroll, largo] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(scroll).toBeLessThanOrEqual(largo);
      const barra = (await page.getByRole('meter', { name: 'Orçamento de Comida' }).boundingBox())!;
      const traco = (await page.locator('[data-parte="hoje"]').boundingBox())!;
      expect(traco.x).toBeGreaterThanOrEqual(barra.x);
      expect(traco.x + traco.width).toBeLessThanOrEqual(barra.x + barra.width);
      const cartao = (await page.getByRole('region', { name: 'Comida em dezembro' }).boundingBox())!;
      expect(cartao.x + cartao.width).toBeLessThanOrEqual(largo);
    });

const TEMAS: Tema[] = ['light', 'dark'];
for (const estado of ['sem-aviso', 'indo-rapido', 'passou'] as const)
  for (const largura of ['celular', 'desktop'] as const)
    for (const tema of TEMAS)
      test(`axe: orçamento ${estado} em ${largura} (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
        await semear(page, demoCom(estado));
        await abrir(page, ROTA, { largura, tema });
        if (estado === 'indo-rapido') await expect(page.getByText(/^Indo rápido: sobram/)).toBeVisible();
        if (estado === 'passou') await expect(page.getByText(/^Passou R\$/).first()).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });

test('axe: campo de orçamento aberto, com a referência do mês anterior', async ({ page }) => {
  await semear(page, demoCom('sem-aviso'));
  await abrir(page, ROTA, { largura: 'celular' });
  await page.getByRole('button', { name: 'Mudar orçamento' }).click();
  await expect(page.getByLabel('Orçamento por mês')).toBeFocused();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});
