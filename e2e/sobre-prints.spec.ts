import { expect, test } from '@playwright/test';
import { abrir, capturasDoDisco, type Largura, type Tema } from './apoio';

/** Prints da apresentação para o PR: `npx cross-env PRINTS_DIR=docs/prints/visual-7-sobre/depois npm run prints:sobre`. */
const DIR = process.env.PRINTS_DIR;
const LARGURAS: Largura[] = ['celular', 'notebook', 'desktop'];
const PX: Record<Largura, number> = { celular: 390, tablet: 768, notebook: 1024, desktop: 1440 };
const TEMAS: Tema[] = ['light', 'dark'];

test.skip(!DIR, 'defina PRINTS_DIR para gerar os prints');

for (const largura of LARGURAS)
  for (const tema of TEMAS)
    test(`print: sobre ${PX[largura]} ${tema}`, async ({ page }) => {
      await capturasDoDisco(page);
      await abrir(page, '/sobre', { largura, tema });
      await page.evaluate(() => document.fonts.ready);
      // As capturas do app são lazy: cada uma entra na tela antes do print, para carregar.
      for (const img of await page.locator('main img:visible').all()) {
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        fullPage: true,
        animations: 'disabled',
        path: `${DIR}/sobre-${PX[largura]}-${tema === 'dark' ? 'escuro' : 'claro'}.png`,
      });
    });

const LACUNAS = ['Quanto você tem hoje, em reais', 'Contas que ainda vencem este mês, em reais (opcional)'];
/** A abertura com um erro numa lacuna e com valores longos em 360px. */
const CASOS = [
  { nome: 'erro-390', tamanho: { width: 390, height: 844 }, valores: ['abc', '350,00'] },
  { nome: 'valor-longo-360', tamanho: { width: 360, height: 780 }, valores: ['1.234.567,89', '234.567,89'] },
];
for (const { nome, tamanho, valores } of CASOS)
  for (const tema of TEMAS)
    test(`print: sobre ${nome} ${tema}`, async ({ page }) => {
      await capturasDoDisco(page);
      await abrir(page, '/sobre', { largura: tamanho, tema });
      for (const [i, valor] of valores.entries()) await page.getByLabel(LACUNAS[i]).fill(valor);
      await page.evaluate(() => { (document.activeElement as HTMLElement).blur(); window.scrollTo(0, 0); });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ animations: 'disabled', path: `${DIR}/sobre-${nome}-${tema === 'dark' ? 'escuro' : 'claro'}.png` });
    });
