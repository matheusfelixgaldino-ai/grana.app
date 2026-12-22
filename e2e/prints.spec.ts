import { test } from '@playwright/test';
import { abrir, estadoDemo, HOJE, semear, type Estado, type Largura, type Tema } from './apoio';
import { CATEGORIAS_INICIAIS } from '../src/lib/categorias/catalogo';
import { gastoNoMes } from '../src/lib/orcamento/calculo';

/** Prints do PR. Só rodam com PRINTS_DIR: `npx cross-env PRINTS_DIR=docs/prints/fase-2/depois npm run prints`. */
const DIR = process.env.PRINTS_DIR;
/** O demo com o orçamento de Comida no estado pedido (o demo já vem sem aviso). */
function demoOrcamento(estado: 'indo-rapido' | 'passou'): Estado {
  const demo = estadoDemo();
  const gasto = gastoNoMes(demo.lancamentos, CATEGORIAS_INICIAIS, 'comida', HOJE);
  const orcamento = estado === 'indo-rapido' ? Math.ceil(gasto / 0.8) : Math.floor(gasto * 0.9);
  return { ...demo, categorias: CATEGORIAS_INICIAIS.map((c) => (c.id === 'comida' ? { ...c, orcamento } : c)) };
}
/** O demo com duas metas (Fase 5): o demo de verdade não tem metas. */
function demoMetas(): Estado {
  const demo = estadoDemo();
  return {
    ...demo,
    metas: [
      { id: 'viagem', nome: 'Viagem', valorMensal: 15000, alvo: 300000 },
      { id: 'reserva', nome: 'Reserva', valorMensal: 5000 },
    ],
    lancamentos: [
      ...demo.lancamentos,
      { id: 'g1', tipo: 'gasto', valor: 45000, data: '2026-11-05', descricao: 'Guardar para Viagem', criadoEm: '2026-11-05T10:00:00-03:00', metaId: 'viagem' },
    ],
  } as Estado;
}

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
