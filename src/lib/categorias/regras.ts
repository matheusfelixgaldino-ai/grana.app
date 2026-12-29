import type { Lancamento } from '@/lib/folego/tipos';
import { CATEGORIAS_INICIAIS, ID_OUTROS, LIMITE_NOME, type Categoria } from './catalogo';

const OUTROS_PADRAO = CATEGORIAS_INICIAIS.find((c) => c.id === ID_OUTROS)!;

/** Sem maiúsculas, sem acentos e sem espaços nas pontas: "  Saúde " → "saude". */
export function normalizarNome(nome: string): string {
  return nome.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Gasto que tem categoria: o do dia a dia. Pagamento de conta fixa e valor guardado para uma meta não têm, e
 * ficam fora do resumo, dos orçamentos, das contagens, do filtro e da sugestão; todos usam esta mesma regra.
 */
export function ehGastoVariavel(l: Lancamento): boolean {
  return l.tipo === 'gasto' && !l.contaFixaId && !l.metaId;
}

/** Nome atual da categoria fixa ("Outros", se a pessoa não renomeou). */
export function nomeDeOutros(categorias: Categoria[]): string {
  return (categorias.find((c) => c.id === ID_OUTROS) ?? OUTROS_PADRAO).nome;
}

/** O próprio nome ou, se outra categoria já o usa, o primeiro livre: "Lazer 2", "Lazer 3"… */
export function nomeLivre(nome: string, categorias: Categoria[]): string {
  const usados = new Set(categorias.map((c) => normalizarNome(c.nome)));
  let livre = nome;
  for (let n = 2; usados.has(normalizarNome(livre)); n++) {
    const sufixo = ` ${n}`;
    livre = nome.slice(0, LIMITE_NOME - sufixo.length).trimEnd() + sufixo;
  }
  return livre;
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

/**
 * `a` vale mais que `b` para a sugestão. O que a pessoa registrou à mão vence o que veio de um CSV (gasto do dia a dia
 * com `foraDoSaldo`), que pode ser antigo. Entre iguais, o registrado depois; se foi junto, o de data mais recente.
 */
function maisNovo(a: Lancamento, b: Lancamento): boolean {
  if (!a.foraDoSaldo !== !b.foraDoSaldo) return !a.foraDoSaldo;
  const diferenca = Date.parse(a.criadoEm) - Date.parse(b.criadoEm);
  return diferenca !== 0 ? diferenca > 0 : a.data >= b.data;
}

/** Categoria do último gasto com a mesma descrição, se ela ainda existir. */
export function sugerirCategoria(descricao: string, lancamentos: Lancamento[], categorias: Categoria[]): string | null {
  const alvo = normalizarNome(descricao);
  if (!alvo) return null;
  let ultimo: Lancamento | null = null;
  for (const l of lancamentos) {
    if (!ehGastoVariavel(l) || normalizarNome(l.descricao) !== alvo) continue;
    if (!ultimo || maisNovo(l, ultimo)) ultimo = l;
  }
  const id = ultimo?.categoriaId;
  return id && categorias.some((c) => c.id === id) ? id : null;
}
