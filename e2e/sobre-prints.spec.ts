import { expect, test } from '@playwright/test';
import { abrir, type Largura, type Tema } from './apoio';

/** Prints da apresentação para o PR: `npx cross-env PRINTS_DIR=docs/prints/landing/provisorio npm run prints:sobre`. */
const DIR = process.env.PRINTS_DIR;
const LARGURAS: Largura[] = ['celular', 'notebook', 'desktop'];
const PX: Record<Largura, number> = { celular: 390, tablet: 768, notebook: 1024, desktop: 1440 };
const TEMAS: Tema[] = ['light', 'dark'];

test.skip(!DIR, 'defina PRINTS_DIR para gerar os prints');

for (const largura of LARGURAS)
  for (const tema of TEMAS)
    test(`print: sobre ${PX[largura]} ${tema}`, async ({ page }) => {
      await abrir(page, '/sobre', { largura, tema });
      await page.evaluate(() => document.fonts.ready);
      // As capturas do app são lazy: cada uma entra na tela antes do print, para carregar.
      for (const img of await page.locator('main img').all()) {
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
