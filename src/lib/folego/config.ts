/** Limiares e janela do fôlego (PRODUCT.md › Capabilities and Constraints). */
export interface ConfigFolego {
  /** Cobertura a partir da qual o estado é "folgado" (inclusive). */
  limiarFolgado: number;
  /** Cobertura a partir da qual o estado é "no limite" (inclusive); abaixo disso, "apertado". */
  limiarNoLimite: number;
  /** Dias de histórico usados para medir o ritmo de gasto. */
  janelaRitmoDias: number;
  /** Com até tantos dias de dados, o ritmo é mostrado como estimativa. */
  diasEstimativa: number;
}

export const CONFIG_FOLEGO: ConfigFolego = {
  limiarFolgado: 1.1,
  limiarNoLimite: 0.9,
  janelaRitmoDias: 30,
  diasEstimativa: 7,
};
