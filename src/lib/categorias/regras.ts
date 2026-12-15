import type { Lancamento } from '@/lib/folego/tipos';
import { CATEGORIAS_INICIAIS, ID_OUTROS, LIMITE_NOME, type Categoria } from './catalogo';

const OUTROS_PADRAO = CATEGORIAS_INICIAIS.find((c) => c.id === ID_OUTROS)!;

/** Sem maiúsculas, sem acentos e sem espaços nas pontas: "  Saúde " → "saude". */
export function normalizarNome(nome: string): string {
  return nome.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Categoria em que um gasto conta. Sem categoria, ou com uma que foi excluída, conta como Outros. */
export function categoriaDe(l: Lancamento, categorias: Categoria[]): Categoria {
  const outros = categorias.find((c) => c.id === ID_OUTROS) ?? OUTROS_PADRAO;
  if (!l.categoriaId) return outros;
  return categorias.find((c) => c.id === l.categoriaId) ?? outros;
}

/** Mensagem de erro do nome, ou null se ele serve. `ignorarId`: a categoria que está sendo editada. */
export function validarNome(nome: string, categorias: Categoria[], ignorarId?: string): string | null {
  const limpo = nome.trim();
  if (!limpo) return 'Dê um nome à categoria';
  if (limpo.length > LIMITE_NOME) return `Use até ${LIMITE_NOME} caracteres`;
  const alvo = normalizarNome(limpo);
  if (categorias.some((c) => c.id !== ignorarId && normalizarNome(c.nome) === alvo)) {
    return 'Já existe uma categoria com esse nome';
  }
  return null;
}

/** Categoria do último gasto com a mesma descrição, se ela ainda existir. */
export function sugerirCategoria(descricao: string, lancamentos: Lancamento[], categorias: Categoria[]): string | null {
  const alvo = normalizarNome(descricao);
  if (!alvo) return null;
  let ultimo: Lancamento | null = null;
  for (const l of lancamentos) {
    if (l.tipo !== 'gasto' || normalizarNome(l.descricao) !== alvo) continue;
    if (!ultimo || Date.parse(l.criadoEm) > Date.parse(ultimo.criadoEm)) ultimo = l;
  }
  const id = ultimo?.categoriaId;
  return id && categorias.some((c) => c.id === id) ? id : null;
}
