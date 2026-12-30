import { CATEGORIAS_INICIAIS, type Categoria } from '@/lib/categorias/catalogo';
import { hojeLocal, mesDe } from '@/lib/datas';
import type { AjusteSaldo, ContaFixa, Lancamento, Meta } from '@/lib/folego/tipos';
import type { OrigemExemplo } from './exemplo';

/** O que fica gravado no navegador. */
export interface DadosPersistidos {
  ajuste: AjusteSaldo | null;
  contas: ContaFixa[];
  /** Metas de economia (Fase 5). Estados gravados antes delas não têm a chave: valem como []. */
  metas: Meta[];
  lancamentos: Lancamento[];
  /** Dados de exemplo carregados ("ver com dados de exemplo"). */
  demo: boolean;
  /** Como o exemplo foi carregado, para separar depois o que é da pessoa (issue #3). null fora do exemplo. */
  origemExemplo: OrigemExemplo | null;
  categorias: Categoria[];
}

/** Versão do formato gravado e da cópia de segurança. */
export const VERSAO = 3;
export const VAZIO: DadosPersistidos = {
  ajuste: null,
  contas: [],
  metas: [],
  lancamentos: [],
  demo: false,
  origemExemplo: null,
  categorias: CATEGORIAS_INICIAIS,
};

/**
 * v1 → v2: ganha as categorias iniciais; os gastos antigos ficam sem categoria ("Outros").
 * v2 → v3: as contas passam a contar do mês em que a migração roda, para ninguém ganhar dívidas antigas.
 * Antes, "não mexe no saldo" era ter sido registrado exatamente 1 ms antes dele: agora é a marca `foraDoSaldo`.
 */
export function migrar(persistido: unknown, versao: number): DadosPersistidos {
  let estado = (persistido ?? {}) as DadosPersistidos;
  if (versao < 2) estado = { ...estado, categorias: CATEGORIAS_INICIAIS };
  if (versao < 3) {
    const desde = mesDe(hojeLocal());
    const umMsAntes = estado.ajuste ? Date.parse(estado.ajuste.definidoEm) - 1 : null;
    estado = {
      ...estado,
      contas: (estado.contas ?? []).map((c) => ({ ...c, desde })),
      lancamentos: (estado.lancamentos ?? []).map((l) => (Date.parse(l.criadoEm) === umMsAntes ? { ...l, foraDoSaldo: true } : l)),
    };
  }
  return estado;
}
