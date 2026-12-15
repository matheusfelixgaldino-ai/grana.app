import { test } from '@playwright/test';
import { abrir, estadoDemo, semear, type Largura, type Tema } from './apoio';

/** Prints do PR. Só rodam com PRINTS_DIR: `npx cross-env PRINTS_DIR=docs/prints/fase-2/depois npm run prints`. */
const DIR = process.env.PRINTS_DIR;
const TELAS = [
  { nome: 'inicio', rota: '/' },
  { nome: 'lancamentos', rota: '/lancamentos' },
  { nome: 'ajustes', rota: '/ajustes' },
];
const LARGURAS: Largura[] = ['celular', 'notebook', 'desktop'];
const LARGURA_PX: Record<Largura, number> = { celular: 390, tablet: 768, notebook: 1024, desktop: 1440 };
const TEMAS: Tema[] = ['light', 'dark'];

test.skip(!DIR, 'defina PRINTS_DIR para gerar os prints');

for (const t of TELAS)
  for (const largura of LARGURAS)
    for (const tema of TEMAS)
      test(`print: ${t.nome} ${LARGURA_PX[largura]} ${tema}`, async ({ page }) => {
        await semear(page, estadoDemo());
        await abrir(page, t.rota, { largura, tema });
        await page.evaluate(() => document.fonts.ready);
        // Com trilho/lateral (≥ 1024), o print de página inteira cortaria a navegação fixa na altura da janela:
        // a janela cresce até a altura da página, como uma tela alta veria.
        const lateral = largura === 'notebook' || largura === 'desktop';
        if (lateral) {
          const altura = await page.evaluate(() => document.documentElement.scrollHeight);
          await page.setViewportSize({ width: LARGURA_PX[largura], height: Math.max(altura, page.viewportSize()!.height) });
        }
        await page.screenshot({
          fullPage: !lateral,
          animations: 'disabled',
          path: `${DIR}/${t.nome}-${LARGURA_PX[largura]}-${tema === 'dark' ? 'escuro' : 'claro'}.png`,
        });
      });
