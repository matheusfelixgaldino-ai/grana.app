import { CATEGORIAS_INICIAIS, type Categoria } from '@/lib/categorias/catalogo';
import type { AjusteSaldo, ContaFixa, Lancamento } from '@/lib/folego/tipos';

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

/** O que o app guarda da pessoa. Ao ganhar um tipo novo de dado no store, acrescente aqui e em temDadosProprios. */
export interface DadosDoAparelho {
  ajuste: AjusteSaldo | null;
  contas: ContaFixa[];
  lancamentos: Lancamento[];
  categorias: Categoria[];
  demo: boolean;
  /** Metas de economia (Fase 5). Opcional para valer antes e depois de o store ganhar a chave. */
  metas?: readonly unknown[];
}

const mesmasCategorias = (c: Categoria[]) => JSON.stringify(c) === JSON.stringify(CATEGORIAS_INICIAIS);

/**
 * true quando carregar os dados de exemplo apagaria algo: saldo, lançamentos, contas fixas, metas ou
 * categorias diferentes das iniciais (comparadas pelo conteúdo). Lançamentos e Ajustes funcionam sem saldo,
 * então o saldo sozinho não basta. Com o exemplo já aberto, também é true: recarregá-lo apagaria o que a
 * pessoa lançou nele (issue #3), e o app só precisa abrir.
 */
export function temDadosProprios(e: DadosDoAparelho): boolean {
  if (e.demo) return true;
  return (
    e.ajuste !== null ||
    e.lancamentos.length > 0 ||
    e.contas.length > 0 ||
    (e.metas?.length ?? 0) > 0 ||
    !mesmasCategorias(e.categorias)
  );
}
