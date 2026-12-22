/**
 * Quando um orçamento "está indo rápido" (spec da Fase 4 › Tempo é a unidade). Em pontos percentuais inteiros,
 * para a comparação ser feita só com inteiros e nunca errar uma fronteira por arredondamento.
 */
export interface ConfigOrcamento {
  /** Só avisa a partir desta parte do orçamento já usada: uma compra grande no dia 2 não é alerta. */
  usoMinimoPct: number;
  /** Avisa quando a parte usada do orçamento passa a parte do mês por pelo menos tantos pontos. */
  adiantamentoPontos: number;
}

export const CONFIG_ORCAMENTO: ConfigOrcamento = { usoMinimoPct: 50, adiantamentoPontos: 15 };
