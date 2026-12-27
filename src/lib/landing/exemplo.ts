import { CATEGORIAS_INICIAIS, type Categoria } from '@/lib/categorias/catalogo';
import { dadosDaPessoa, temAlgoDaPessoa, type OrigemExemplo } from '@/lib/dados/exemplo';
import type { AjusteSaldo, ContaFixa, Lancamento, Meta } from '@/lib/folego/tipos';

/** Parâmetro que a apresentação (/sobre) usa para abrir o app direto com os dados de exemplo. */
export const PARAM_EXEMPLO = 'exemplo';
export const ROTA_EXEMPLO = `/?${PARAM_EXEMPLO}`;

/**
 * O que fazer ao abrir o app com `?exemplo`: carregar os dados de exemplo, com a data de hoje, só se a pessoa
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
  metas?: Meta[];
  /** Como o exemplo aberto foi carregado (issue #3). Ausente em exemplos gravados antes de ela existir. */
  origemExemplo?: OrigemExemplo | null;
}

const mesmasCategorias = (c: Categoria[]) => JSON.stringify(c) === JSON.stringify(CATEGORIAS_INICIAIS);

/**
 * true quando carregar os dados de exemplo apagaria algo da pessoa: saldo, lançamentos, contas fixas, metas ou
 * categorias diferentes das iniciais (comparadas pelo conteúdo). Lançamentos e Ajustes funcionam sem saldo,
 * então o saldo sozinho não basta.
 * Com o exemplo já aberto, conta só o que a pessoa criou ou mudou nele (dadosDaPessoa): sem nada dela, /?exemplo
 * recarrega o exemplo com a data de hoje, em vez de mostrar dias depois um mês que já virou; com algo dela, o app
 * só abre. Remover um lançamento ou uma conta do exemplo, ou pagar uma conta dele, não é dado da pessoa: recarregar
 * desfaz isso, e não se perde nada dela.
 */
export function temDadosProprios(e: DadosDoAparelho): boolean {
  if (e.demo) return temAlgoDaPessoa(dadosDaPessoa({ ...e, metas: e.metas ?? [], origemExemplo: e.origemExemplo ?? null }));
  return (
    e.ajuste !== null ||
    e.lancamentos.length > 0 ||
    e.contas.length > 0 ||
    (e.metas?.length ?? 0) > 0 ||
    !mesmasCategorias(e.categorias)
  );
}
