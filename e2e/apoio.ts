import { expect, type Page } from '@playwright/test';
import { gerarDemo, type DadosDemo } from '../src/lib/dados/demo';
import { CATEGORIAS_INICIAIS, type Categoria } from '../src/lib/categorias/catalogo';
import { calcularFolego } from '../src/lib/folego/calculo';
import { gastoNoMes } from '../src/lib/orcamento/calculo';

/** As quatro larguras da Fase 2 (DESIGN.md › Layout). */
export const LARGURAS = {
  celular: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  notebook: { width: 1024, height: 768 },
  desktop: { width: 1440, height: 900 },
} as const;
export type Largura = keyof typeof LARGURAS;
export const TODAS: Largura[] = ['celular', 'tablet', 'notebook', 'desktop'];
export type Tema = 'light' | 'dark';

/** Relógio fixo: o demo e os prints não dependem do dia em que os testes rodam. */
export const AGORA = new Date('2026-12-15T12:00:00-03:00');
export const HOJE = '2026-12-15';

/** Estado gravado no navegador; `ajuste: null` = a pessoa ainda não informou o saldo. */
export type Estado = Omit<DadosDemo, 'categorias' | 'ajuste'> & { ajuste: DadosDemo['ajuste'] | null; demo?: boolean; categorias?: Categoria[] };

export function estadoDemo(): Estado {
  return { ...gerarDemo(HOJE, AGORA), demo: true };
}

/** Grava o estado persistido uma vez por aba (navegações seguintes mantêm o que o usuário fez). */
export async function semear(page: Page, estado: Estado) {
  const valor = JSON.stringify({ state: { demo: false, ...estado, categorias: estado.categorias ?? CATEGORIAS_INICIAIS }, version: 3 });
  await page.addInitScript((v) => {
    if (sessionStorage.getItem('grana:semeado')) return;
    localStorage.setItem('grana:v1', v);
    sessionStorage.setItem('grana:semeado', '1');
  }, valor);
}

/** `agora`: outro dia, no lugar de AGORA. `movimento`: com animações; o padrão é `prefers-reduced-motion: reduce`, que mostra tudo pronto. */
export async function abrir(page: Page, rota: string, { largura, tema = 'light', movimento = false, agora = AGORA }: { largura: Largura | { width: number; height: number }; tema?: Tema; movimento?: boolean; agora?: Date }) {
  await page.clock.setFixedTime(agora);
  await page.setViewportSize(typeof largura === 'string' ? LARGURAS[largura] : largura);
  await page.emulateMedia({ colorScheme: tema, reducedMotion: movimento ? 'no-preference' : 'reduce' });
  await page.goto(rota);
  await expect(page.locator('main:not([aria-busy])')).toBeVisible();
}

/**
 * Junta os erros do console e as exceções da página a partir de agora (chame antes de abrir a rota).
 * Erro de hidratação do React aparece aqui como `console.error`.
 */
export function coletarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => erros.push(`pageerror: ${e.message}`));
  return erros;
}

/** O demo com o orçamento de Comida no estado pedido (o demo já vem sem aviso). */
export function demoOrcamento(estado: 'indo-rapido' | 'passou'): Estado {
  const demo = estadoDemo();
  const gasto = gastoNoMes(demo.lancamentos, CATEGORIAS_INICIAIS, 'comida', HOJE);
  const orcamento = estado === 'indo-rapido' ? Math.ceil(gasto / 0.8) : Math.floor(gasto * 0.9);
  return { ...demo, categorias: CATEGORIAS_INICIAIS.map((c) => (c.id === 'comida' ? { ...c, orcamento } : c)) };
}
/** O demo com o saldo ajustado para a régua ficar no estado pedido (o demo já vem no limite). */
export function demoRegua(estado: 'folgado' | 'no-limite' | 'apertado'): Estado {
  const demo = gerarDemo(HOJE, AGORA);
  if (estado === 'no-limite') return { ...demo, demo: true };
  const { disponivel, cobertura } = calcularFolego({ ...demo, hoje: HOJE });
  const alvo = estado === 'folgado' ? 1.4 : 0.7;
  const valor = demo.ajuste.valor + Math.round(disponivel * (alvo / cobertura! - 1));
  return { ...demo, demo: true, ajuste: { ...demo.ajuste, valor } };
}

/** O demo com um gasto de hoje maior que a cota do dia: o número mostra quanto passou, com "−". */
export function demoCotaEstourada(): Estado {
  const demo = estadoDemo();
  const extra = { id: 'extra', tipo: 'gasto' as const, valor: 4500, data: HOJE, descricao: 'Tênis', criadoEm: AGORA.toISOString() };
  return { ...demo, lancamentos: [extra, ...demo.lancamentos] };
}
/** O demo com duas metas (Fase 5): o demo de verdade não tem metas. */
export function demoMetas(): Estado {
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

/** O demo com o saldo já abaixo de zero: a linha do painel cruza o zero no meio do mês. */
export function demoSaldoNegativo(): Estado {
  const demo = estadoDemo();
  const { saldo } = calcularFolego({ ...gerarDemo(HOJE, AGORA), hoje: HOJE });
  return { ...demo, ajuste: { ...demo.ajuste!, valor: demo.ajuste!.valor - saldo - 8000 } };
}
/** Quem começou há 3 dias: saldo informado em 13/12, com gastos só depois disso. */
export function demoTresDias(): Estado {
  const demo = estadoDemo();
  return {
    ...demo,
    ajuste: { valor: 60000, definidoEm: '2026-12-13T08:00:00-03:00' },
    lancamentos: demo.lancamentos.filter((l) => l.data >= '2026-12-13').map((l) => ({ ...l, criadoEm: `${l.data}T11:00:00-03:00` })),
  };
}
/** O demo sem nenhum lançamento em dezembro: o painel mostra só o título e a frase. */
export function demoSemMes(): Estado {
  const demo = estadoDemo();
  return { ...demo, lancamentos: demo.lancamentos.filter((l) => l.data < '2026-12-01') };
}

/**
 * As capturas de /sobre lidas direto de public/, sem o otimizador do Next: ele guarda a versão antiga em cache depois
 * que uma captura é refeita. Para quem gera imagens da apresentação.
 */
export async function capturasDoDisco(page: Page) {
  await page.route('**/_next/image?*', (rota) => rota.fulfill({ path: `public${new URL(rota.request().url()).searchParams.get('url')}` }));
}

/** A partir daqui, gravar os dados do app falha nesta aba (espaço cheio), até `liberar`. O tema e o resto seguem gravando. */
export async function encher(page: Page) {
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    (window as unknown as { __liberar: () => void }).__liberar = () => (Storage.prototype.setItem = original);
    Storage.prototype.setItem = function (chave: string, valor: string) {
      if (chave === 'grana:v1') throw new DOMException('cheio', 'QuotaExceededError');
      original.call(this, chave, valor);
    };
  });
}
export const liberar = (page: Page) => page.evaluate(() => (window as unknown as { __liberar: () => void }).__liberar());

/** Fonte padrão do navegador a 200%: chame antes de abrir a rota. */
export async function fonte200(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
}
