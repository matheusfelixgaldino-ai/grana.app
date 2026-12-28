import { expect, test } from '@playwright/test';
import { abrir, demoCotaEstourada, demoMetas, demoOrcamento, demoRegua, demoSaldoNegativo, demoSemMes, demoTresDias, estadoDemo, semear, type Estado, type Largura, type Tema } from './apoio';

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
        // A janela cresce até a altura da página: no celular, a pílula de navegação é fixa e o print de página
        // inteira a mostraria no meio do conteúdo.
        const altura = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width: LARGURA_PX[largura], height: Math.max(altura, page.viewportSize()!.height) });
        await page.screenshot({
          animations: 'disabled',
          path: `${DIR}/${t.nome}-${LARGURA_PX[largura]}-${tema === 'dark' ? 'escuro' : 'claro'}.png`,
        });
      });

/** O cartão principal de perto: os três estados e a cota do dia estourada. */
const CARTOES: { nome: string; estado: () => Estado; texto: string }[] = [
  { nome: 'folgado', estado: () => demoRegua('folgado'), texto: 'Folgado' },
  { nome: 'no-limite', estado: () => demoRegua('no-limite'), texto: 'No limite' },
  { nome: 'apertado', estado: () => demoRegua('apertado'), texto: 'Apertado' },
  { nome: 'cota-estourada', estado: demoCotaEstourada, texto: 'Você passou da cota de hoje em' },
];

for (const c of CARTOES)
  for (const largura of ['celular', 'notebook'] as const)
    for (const tema of TEMAS)
      test(`print: cartao ${c.nome} ${LARGURA_PX[largura]} ${tema}`, async ({ page }) => {
        await semear(page, c.estado());
        await abrir(page, '/', { largura, tema });
        await page.evaluate(() => document.fonts.ready);
        await expect(page.getByText(c.texto, { exact: true })).toBeVisible();
        const altura = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width: LARGURA_PX[largura], height: altura });
        await page.getByTestId('cartao-principal').screenshot({
          animations: 'disabled',
          path: `${DIR}/cartao-${c.nome}-${LARGURA_PX[largura]}-${tema === 'dark' ? 'escuro' : 'claro'}.png`,
        });
      });

/** O painel "Seu mês, dia a dia" de perto. */
const PAINEIS: { nome: string; estado: () => Estado; voltar?: number }[] = [
  { nome: 'folgado', estado: () => demoRegua('folgado') },
  { nome: 'apertado', estado: () => demoRegua('apertado') },
  { nome: 'saldo-negativo', estado: demoSaldoNegativo },
  { nome: 'tres-dias', estado: demoTresDias },
  { nome: 'sem-lancamentos', estado: demoSemMes },
  { nome: 'dia-escolhido', estado: estadoDemo, voltar: 3 },
];

for (const p of PAINEIS)
  for (const largura of ['celular', 'notebook'] as const)
    for (const tema of TEMAS)
      test(`print: painel ${p.nome} ${LARGURA_PX[largura]} ${tema}`, async ({ page }) => {
        await semear(page, p.estado());
        await abrir(page, '/', { largura, tema });
        await page.evaluate(() => document.fonts.ready);
        const altura = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width: LARGURA_PX[largura], height: altura });
        if (p.voltar) {
          await page.getByRole('slider', { name: 'Dia do mês' }).focus();
          for (let i = 0; i < p.voltar; i++) await page.keyboard.press('ArrowLeft');
          await page.evaluate(() => (document.activeElement as HTMLElement).blur());
        }
        await page.getByRole('region', { name: 'Seu mês, dia a dia' }).screenshot({
          animations: 'disabled',
          path: `${DIR}/painel-${p.nome}-${LARGURA_PX[largura]}-${tema === 'dark' ? 'escuro' : 'claro'}.png`,
        });
      });
