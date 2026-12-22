import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrir, estadoDemo, semear, type Estado, type Tema } from './apoio';

const NOME_LONGO = 'ReservaDeEmergênciaParaOCarro';
/** O demo com duas metas: uma com alvo e um guardado em novembro, outra de nome longo, sem alvo. */
function demoComMetas(): Estado & { metas: unknown[] } {
  const demo = estadoDemo();
  return {
    ...demo,
    metas: [
      { id: 'viagem', nome: 'Viagem', valorMensal: 15000, alvo: 300000 },
      { id: 'reserva', nome: NOME_LONGO, valorMensal: 5000 },
    ],
    lancamentos: [
      ...demo.lancamentos,
      { id: 'g1', tipo: 'gasto', valor: 15000, data: '2026-11-05', descricao: 'Guardar para Viagem', criadoEm: '2026-11-05T10:00:00-03:00', metaId: 'viagem' },
    ],
  };
}

async function fonteDoUsuario(page: Page, z: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * z), fixed: Math.round(13 * z) } });
}
const semRolagemLateral = async (page: Page) => {
  const [scroll, largo] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(scroll).toBeLessThanOrEqual(largo);
};

test('celular: marcar como guardado e pular, no Início', async ({ page }) => {
  await semear(page, demoComMetas() as Estado);
  await abrir(page, '/', { largura: 'celular' });
  const vence = page.getByRole('region', { name: 'Ainda vence este mês' });
  await expect(vence.getByText('Guardar para Viagem', { exact: true })).toBeVisible();
  await vence.getByRole('button', { name: /^Marcar como guardado\s?: Guardar para Viagem$/ }).click();
  await expect(vence.getByText('Guardar para Viagem', { exact: true })).toHaveCount(0);
  await vence.getByRole('button', { name: new RegExp(`^Pular este mês\\s?: Guardar para ${NOME_LONGO}$`) }).click();
  await expect(page.getByText(`${NOME_LONGO} fica para o mês que vem.`)).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(vence.getByText(`Guardar para ${NOME_LONGO}`, { exact: true })).toBeVisible();
});

for (const largura of ['celular', 'notebook'] as const)
  for (const rota of ['/', '/ajustes'])
    test(`${largura}, fonte a 200%: ${rota} com metas, sem rolagem lateral`, async ({ page }) => {
      await fonteDoUsuario(page, 2);
      await semear(page, demoComMetas() as Estado);
      await abrir(page, rota, { largura });
      await semRolagemLateral(page);
      if (rota === '/ajustes') {
        await page.getByRole('button', { name: 'Nova meta' }).click();
        await semRolagemLateral(page);
      }
    });

const TEMAS: Tema[] = ['light', 'dark'];
for (const rota of ['/', '/ajustes'])
  for (const largura of ['celular', 'desktop'] as const)
    for (const tema of TEMAS)
      test(`axe: ${rota} com metas em ${largura} (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
        await semear(page, demoComMetas() as Estado);
        await abrir(page, rota, { largura, tema });
        if (rota === '/ajustes') await page.getByRole('button', { name: 'Editar Viagem' }).click();
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });

test('demo sem metas: o Início fica como antes', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: 'celular' });
  await expect(page.getByText(/Guardar para|meta de economia/)).toHaveCount(0);
});
