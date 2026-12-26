import { test } from '@playwright/test';
import { abrir, demoMetas, demoOrcamento, estadoDemo, semear, type Estado } from './apoio';

/**
 * Imagens do README: uma tela de celular (390×844, densidade 2), tema claro, em cada destaque.
 * Só rodam com README_PRINTS=1: `npx cross-env README_PRINTS=1 npm run prints:readme`.
 */
test.skip(!process.env.README_PRINTS, 'defina README_PRINTS=1 para gerar as imagens do README');
test.use({ deviceScaleFactor: 2 });

const TELAS: { nome: string; rota: string; estado?: () => Estado; rolarAte?: string }[] = [
  { nome: 'inicio', rota: '/' },
  { nome: 'orcamento', rota: '/lancamentos?categoria=comida#historico', estado: () => demoOrcamento('indo-rapido'), rolarAte: '#historico' },
  { nome: 'metas', rota: '/', estado: demoMetas, rolarAte: '#vence-este-mes' },
  { nome: 'sobre', rota: '/sobre' },
];

for (const t of TELAS)
  test(`readme: ${t.nome}`, async ({ page }) => {
    if (t.rota !== '/sobre') await semear(page, t.estado?.() ?? estadoDemo());
    await abrir(page, t.rota, { largura: 'celular' });
    await page.evaluate(() => document.fonts.ready);
    if (t.rolarAte) await page.locator(t.rolarAte).evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await page.screenshot({ animations: 'disabled', path: `docs/prints/readme/${t.nome}.png` });
  });
