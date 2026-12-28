import { expect, test } from '@playwright/test';
import { abrir, demoMetas, demoOrcamento, demoRegua, estadoDemo, semear, type Estado, type Largura, type Tema } from './apoio';

/** Prints do PR. Só rodam com PRINTS_DIR: `npx cross-env PRINTS_DIR=docs/prints/fase-2/depois npm run prints`. */
const DIR = process.env.PRINTS_DIR;
const LARGURAS: Largura[] = ['celular', 'notebook', 'desktop'];
const TELAS: { nome: string; rota: string; estado?: () => Estado; larguras?: Largura[] }[] = [
  { nome: 'inicio', rota: '/' },
  { nome: 'lancamentos', rota: '/lancamentos' },
  { nome: 'ajustes', rota: '/ajustes' },
  { nome: 'orcamento', rota: '/lancamentos?categoria=comida' },
  { nome: 'orcamento-indo-rapido', rota: '/lancamentos?categoria=comida', estado: () => demoOrcamento('indo-rapido'), larguras: ['celular', 'desktop'] },
  { nome: 'orcamento-passou', rota: '/lancamentos?categoria=comida', estado: () => demoOrcamento('passou'), larguras: ['celular', 'desktop'] },
  { nome: 'inicio-metas', rota: '/', estado: demoMetas, larguras: ['celular', 'desktop'] },
  { nome: 'ajustes-metas', rota: '/ajustes', estado: demoMetas, larguras: ['celular', 'desktop'] },
];
const LARGURA_PX: Record<Largura, number> = { celular: 390, tablet: 768, notebook: 1024, desktop: 1440 };
const TEMAS: Tema[] = ['light', 'dark'];

test.skip(!DIR, 'defina PRINTS_DIR para gerar os prints');

for (const t of TELAS)
  for (const largura of t.larguras ?? LARGURAS)
    for (const tema of TEMAS)
      test(`print: ${t.nome} ${LARGURA_PX[largura]} ${tema}`, async ({ page }) => {
        await semear(page, t.estado?.() ?? estadoDemo());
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

/** A régua de perto, com o selo e a frase, nos três estados. */
const REGUAS = [
  { estado: 'folgado', rotulo: 'Folgado' },
  { estado: 'no-limite', rotulo: 'No limite' },
  { estado: 'apertado', rotulo: 'Apertado' },
] as const;

for (const { estado, rotulo } of REGUAS)
  for (const tema of TEMAS)
    test(`print: regua ${estado} ${tema}`, async ({ page }) => {
      await semear(page, demoRegua(estado));
      await abrir(page, '/', { largura: 'celular', tema });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByText(rotulo, { exact: true })).toBeVisible();
      const regua = (await page.getByRole('meter', { name: 'Régua de fôlego' }).boundingBox())!;
      const selo = (await page.getByText(rotulo, { exact: true }).boundingBox())!;
      await page.screenshot({
        animations: 'disabled',
        clip: { x: 0, y: regua.y - 24, width: 390, height: selo.y + selo.height + 80 - (regua.y - 24) },
        path: `${DIR}/regua-${estado}-${tema === 'dark' ? 'escuro' : 'claro'}.png`,
      });
    });
