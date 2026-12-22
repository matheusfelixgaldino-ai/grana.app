import { diasRestantesNoMes, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import type { Lancamento } from '@/lib/folego/tipos';
import type { Categoria } from '@/lib/categorias/catalogo';
import { ondeMaisGastei } from '@/lib/categorias/resumo';
import { CONFIG_ORCAMENTO, type ConfigOrcamento } from './config';

/** Sem aviso quando tudo vai bem: o orçamento não tem estado "bom" com selo, para não parecer a régua. */
export type EstadoOrcamento = 'sem-aviso' | 'indo-rapido' | 'passou';

export interface ResumoOrcamento {
  /** Centavos por mês. */
  orcamento: number;
  /** Gasto do dia a dia na categoria, neste mês, até hoje. */
  gasto: number;
  /** orcamento − gasto; negativo quando passou. */
  restante: number;
  /** gasto ÷ orcamento (pode passar de 1). */
  parteUsada: number;
  /** Dia de hoje ÷ dias do mês, contando hoje como já passado. */
  parteDoMes: number;
  /** Dias até o fim do mês, contando hoje. */
  diasRestantes: number;
  /** Dia do mês de hoje e quantos dias o mês tem. */
  dia: number;
  diasNoMes: number;
  estado: EstadoOrcamento;
}

export function resumirOrcamento(
  orcamento: number,
  gasto: number,
  hoje: DataISO,
  config: ConfigOrcamento = CONFIG_ORCAMENTO,
): ResumoOrcamento {
  const dia = Number(hoje.slice(8, 10));
  const diasNoMes = Number(ultimoDiaDoMes(hoje).slice(8, 10));
  // Em inteiros: parteUsada ≥ usoMinimo e parteUsada − parteDoMes ≥ adiantamento.
  const usouOMinimo = gasto * 100 >= config.usoMinimoPct * orcamento;
  const adiantado = (gasto * diasNoMes - dia * orcamento) * 100 >= config.adiantamentoPontos * orcamento * diasNoMes;
  const estado: EstadoOrcamento = gasto > orcamento ? 'passou' : usouOMinimo && adiantado ? 'indo-rapido' : 'sem-aviso';
  return {
    orcamento,
    gasto,
    restante: orcamento - gasto,
    parteUsada: gasto / orcamento,
    parteDoMes: dia / diasNoMes,
    diasRestantes: diasRestantesNoMes(hoje),
    dia,
    diasNoMes,
    estado,
  };
}

/** O que conta para o orçamento é o mesmo do "Onde mais foi este mês": gastos do dia a dia, deste mês, até hoje. */
export function gastoNoMes(lancamentos: Lancamento[], categorias: Categoria[], categoriaId: string, hoje: DataISO): number {
  return ondeMaisGastei(lancamentos, categorias, hoje).find((i) => i.categoria.id === categoriaId)?.total ?? 0;
}
