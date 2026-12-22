import { diasRestantesNoMes, mesDe, somarDias, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import { calcularFolego } from '@/lib/folego/calculo';
import type { AjusteSaldo, ContaFixa, Lancamento } from '@/lib/folego/tipos';
import { CATEGORIAS_INICIAIS, type Categoria } from '@/lib/categorias/catalogo';
import { gastoNoMes } from '@/lib/orcamento/calculo';

/** Cobertura-alvo do modo demo: "no limite" (entre 90% e 110%), um pouco abaixo de 100%. */
export const COBERTURA_DEMO = 0.95;

export interface DadosDemo {
  ajuste: AjusteSaldo;
  contas: ContaFixa[];
  lancamentos: Lancamento[];
  categorias: Categoria[];
}

/** Categoria de cada gasto do demo (spec da Fase 3 › Demo). */
const CATEGORIA_DO_GASTO: Record<string, string> = {
  'Ônibus': 'transporte', 'Uber': 'transporte', 'Recarga do bilhete': 'transporte',
  'Lanche': 'comida', 'Café': 'comida', 'iFood': 'comida', 'Padaria': 'comida', 'Açaí': 'comida',
  'Mercado': 'mercado',
  'Farmácia': 'saude',
  'Cinema': 'lazer',
  'Barbearia': 'compras', 'Presente de aniversário': 'compras',
};

const CONTAS: ContaFixa[] = [
  { id: 'demo-celular', descricao: 'Celular', valor: 4999, diaVencimento: 12 },
  { id: 'demo-streaming', descricao: 'Streaming', valor: 2190, diaVencimento: 18 },
  { id: 'demo-academia', descricao: 'Academia', valor: 8990, diaVencimento: 20 },
];

/** [dias atrás, descrição, centavos]: um mês típico de quem tem 18–28 anos e renda apertada. */
const GASTOS: [number, string, number][] = [
  [1, 'Ônibus', 440], [1, 'Lanche', 1890],
  [2, 'Mercado', 8735],
  [3, 'Ônibus', 440], [3, 'Café', 750],
  [4, 'iFood', 3290],
  [5, 'Ônibus', 440], [5, 'Farmácia', 2349],
  [6, 'Uber', 1470],
  [7, 'Padaria', 1280], [7, 'Ônibus', 440],
  [8, 'Cinema', 2800],
  [9, 'Mercado', 6412],
  [10, 'Ônibus', 440], [10, 'Lanche', 2150],
  [12, 'Recarga do bilhete', 5000],
  [13, 'Café', 690], [13, 'Ônibus', 440],
  [14, 'iFood', 2790],
  [15, 'Barbearia', 3500],
  [16, 'Ônibus', 440], [16, 'Lanche', 1690],
  [17, 'Mercado', 9120],
  [19, 'Uber', 1860],
  [20, 'Ônibus', 440], [20, 'Açaí', 1800],
  [22, 'Farmácia', 1575],
  [23, 'Padaria', 940], [23, 'Ônibus', 440],
  [25, 'Presente de aniversário', 4500],
  [26, 'Ônibus', 440], [26, 'Lanche', 1890],
  [28, 'Mercado', 7380],
  [29, 'Café', 750],
];

const GASTOS_DE_HOJE: [string, number][] = [
  ['Ônibus', 440],
  ['Café', 750],
];

const ENTRADAS: [number, string, number][] = [
  [11, 'Freela de design', 35000],
  [24, 'Pix da vó', 5000],
];

/**
 * Dados de exemplo determinísticos para `hoje`, calibrados para cobertura ≈ 95%.
 * O histórico foi registrado antes do ajuste de saldo (só alimenta o ritmo);
 * os gastos de hoje vieram depois (já saíram do saldo e da cota do dia).
 */
export function gerarDemo(hoje: DataISO, agora: Date): DadosDemo {
  const t = agora.getTime();
  const antes = new Date(t - 2 * 3600_000).toISOString();
  const definidoEm = new Date(t - 3600_000).toISOString();
  const depois = new Date(t - 60_000).toISOString();

  const lancamentos: Lancamento[] = [];
  const add = (l: Omit<Lancamento, 'id'>) => lancamentos.push({ ...l, id: `demo-${lancamentos.length + 1}` });

  for (const [atras, descricao, valor] of GASTOS)
    add({ tipo: 'gasto', valor, data: somarDias(hoje, -atras), descricao, criadoEm: antes, categoriaId: CATEGORIA_DO_GASTO[descricao] });
  for (const [atras, descricao, valor] of ENTRADAS)
    add({ tipo: 'entrada', valor, data: somarDias(hoje, -atras), descricao, criadoEm: antes });

  const diaDeHoje = Number(hoje.slice(8, 10));
  for (const c of CONTAS) {
    if (c.diaVencimento >= diaDeHoje) continue;
    const data = `${mesDe(hoje)}-${String(c.diaVencimento).padStart(2, '0')}`;
    add({ tipo: 'gasto', valor: c.valor, data, descricao: c.descricao, criadoEm: antes, contaFixaId: c.id });
  }
  for (const [descricao, valor] of GASTOS_DE_HOJE)
    add({ tipo: 'gasto', valor, data: hoje, descricao, criadoEm: depois, categoriaId: CATEGORIA_DO_GASTO[descricao] });

  // Calibra o saldo informado: disponível = 95% do que o ritmo consome até o fim do mês.
  const contas = CONTAS.map((c) => ({ ...c }));
  const base = calcularFolego({ ajuste: { valor: 0, definidoEm }, contas, lancamentos, hoje });
  const alvo = Math.round(COBERTURA_DEMO * base.ritmoDiario * diasRestantesNoMes(hoje));
  return { ajuste: { valor: alvo - base.disponivel, definidoEm }, contas, lancamentos, categorias: comOrcamentoEmComida(lancamentos, hoje) };
}

/**
 * Só Comida tem orçamento no demo, e ele fica sem aviso em qualquer dia: a parte usada nunca passa a parte do mês
 * (gasto ÷ parte do mês, arredondado para cima em R$ 10,00, com mínimo de R$ 100,00).
 */
function comOrcamentoEmComida(lancamentos: Lancamento[], hoje: DataISO): Categoria[] {
  const gasto = gastoNoMes(lancamentos, CATEGORIAS_INICIAIS, 'comida', hoje);
  const parteDoMes = Number(hoje.slice(8, 10)) / Number(ultimoDiaDoMes(hoje).slice(8, 10));
  const orcamento = Math.max(10000, Math.ceil(gasto / parteDoMes / 1000) * 1000);
  return CATEGORIAS_INICIAIS.map((c) => (c.id === 'comida' ? { ...c, orcamento } : c));
}
