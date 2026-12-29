import { test } from '@playwright/test';
import { abrir, capturasDoDisco, demoMetas, estadoDemo, semear, type Estado } from './apoio';

/**
 * Imagens do README, no tema claro e com densidade 2: o Início no computador (1280×800) e uma tela de celular
 * (390×844) em cada destaque. São os dados de exemplo, sem a faixa que avisa disso: o texto do README avisa.
 * Só rodam com README_PRINTS=1: `npx cross-env README_PRINTS=1 npm run prints:readme`.
 */
test.skip(!process.env.README_PRINTS, 'defina README_PRINTS=1 para gerar as imagens do README');
test.use({ deviceScaleFactor: 2 });

const TELAS: { nome: string; rota: string; estado?: () => Estado; rolarAte?: string; computador?: boolean }[] = [
  { nome: 'inicio-computador', rota: '/', computador: true },
  { nome: 'inicio', rota: '/' },
  { nome: 'mes', rota: '/', rolarAte: '[aria-labelledby="seu-mes"]' },
  { nome: 'orcamento', rota: '/lancamentos?categoria=comida#historico', estado: estadoDemo, rolarAte: '#historico' },
  { nome: 'metas', rota: '/', estado: demoMetas, rolarAte: '#vence-este-mes' },
  { nome: 'sobre', rota: '/sobre' },
];

for (const t of TELAS)
  test(`readme: ${t.nome}`, async ({ page }) => {
    if (t.rota === '/sobre') await capturasDoDisco(page);
    else await semear(page, { ...(t.estado?.() ?? estadoDemo()), demo: false });
    await abrir(page, t.rota, { largura: t.computador ? { width: 1280, height: 800 } : 'celular' });
    await page.evaluate(() => document.fonts.ready);
    if (t.rolarAte) await page.locator(t.rolarAte).evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 16));
    await page.screenshot({ animations: 'disabled', path: `docs/prints/readme/${t.nome}.png` });
  });
