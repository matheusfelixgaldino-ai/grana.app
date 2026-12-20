/** Parâmetro que a apresentação (/sobre) usa para abrir o app direto com os dados de exemplo. */
export const PARAM_EXEMPLO = 'exemplo';
export const ROTA_EXEMPLO = `/?${PARAM_EXEMPLO}`;

/**
 * O que fazer ao abrir o app com `?exemplo`: carregar os dados de exemplo só se a pessoa ainda
 * não tem dados (nunca apaga nem mistura com os dela) e, havendo o parâmetro, tirá-lo da URL,
 * para recarregar a página ou salvar o atalho não repetir a ação.
 */
export function decidirExemplo(busca: string, temDados: boolean): { carregar: boolean; limpar: boolean } {
  const pedido = new URLSearchParams(busca).has(PARAM_EXEMPLO);
  return { carregar: pedido && !temDados, limpar: pedido };
}
