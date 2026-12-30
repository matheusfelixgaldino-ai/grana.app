import { CATEGORIAS_INICIAIS, type Categoria } from '@/lib/categorias/catalogo';
import type { AjusteSaldo, ContaFixa, Lancamento, Meta } from '@/lib/folego/tipos';

/** Ids dos lançamentos e contas criados por `gerarDemo` (`demo-1`, `demo-celular`…). Os da pessoa são UUIDs. */
const ehDoExemplo = (id: string) => id.startsWith('demo-');

/** Como o exemplo foi carregado: o que dele não é da pessoa, mesmo depois de ela mexer no app. */
export interface OrigemExemplo {
  ajuste: AjusteSaldo;
  categorias: Categoria[];
}

export interface DadosDaPessoa {
  ajuste: AjusteSaldo | null;
  contas: ContaFixa[];
  metas: Meta[];
  lancamentos: Lancamento[];
  categorias: Categoria[];
}

export interface EstadoNoExemplo extends DadosDaPessoa {
  /** null em exemplos gravados antes de a origem existir. */
  origemExemplo: OrigemExemplo | null;
}

/** Tira a chave sem deixar `undefined` gravado: "sem vínculo" é a ausência da propriedade. */
function sem<T extends object, K extends keyof T>(objeto: T, chave: K): T {
  const copia = { ...objeto };
  delete copia[chave];
  return copia;
}

/**
 * O que é da pessoa num app que está mostrando o exemplo (issue #3): tudo o que ela criou ou mudou,
 * sem nada do exemplo e sem lançamento ligado a algo do exemplo.
 * - Lançamentos e contas do exemplo saem (ids `demo-`). Pagar uma conta do exemplo, ou editar
 *   algo dele, é uma ação sobre ele, e sai junto.
 * - Vínculos com o que a própria pessoa criou e excluiu ficam, como o app trata fora do exemplo: sem eles, um
 *   guardado numa meta ou uma conta paga passaria a contar como gasto do dia a dia e mudaria o número do dia.
 * - Metas: o exemplo não tem, então todas são da pessoa.
 * - Categorias: ficam as da pessoa (criadas, renomeadas, excluídas); o orçamento que veio com o exemplo sai,
 *   e o que ela definiu ou mudou fica.
 * - Saldo: o do exemplo nunca vai junto. Um saldo que a pessoa informou no exemplo vai: só acontece com exemplos
 *   gravados antes desta versão (sem a origem), em que informar o saldo não saía do exemplo.
 */
export function dadosDaPessoa(e: EstadoNoExemplo): DadosDaPessoa {
  const origem = e.origemExemplo;
  // Sem a origem gravada, o único orçamento que o exemplo traz é o de Comida.
  const orcamentoDoExemplo = (id: string) =>
    origem ? origem.categorias.find((c) => c.id === id)?.orcamento : id === 'comida' ? e.categorias.find((c) => c.id === id)?.orcamento : undefined;
  const categorias = e.categorias.map((c) =>
    c.orcamento !== undefined && c.orcamento === orcamentoDoExemplo(c.id) ? sem(c, 'orcamento') : c,
  );

  const contas = e.contas.filter((c) => !ehDoExemplo(c.id));
  // O exemplo não tem metas e as categorias dele são as iniciais, que ficam: só a conta paga liga um lançamento ao exemplo.
  const lancamentos = e.lancamentos.filter((l) => !ehDoExemplo(l.id) && !(l.contaFixaId && ehDoExemplo(l.contaFixaId)));

  return { ajuste: ajusteDaPessoa(e), contas, metas: e.metas, lancamentos, categorias };
}

/**
 * O saldo do exemplo nunca é da pessoa. Com a origem gravada, é o dela se for outro. Sem a origem (exemplo gravado
 * antes desta versão), é o dela se foi informado depois do último lançamento do exemplo: o exemplo grava o saldo
 * antes dos próprios gastos.
 */
function ajusteDaPessoa(e: EstadoNoExemplo): AjusteSaldo | null {
  if (!e.ajuste) return null;
  if (e.origemExemplo) return e.ajuste.definidoEm !== e.origemExemplo.ajuste.definidoEm ? e.ajuste : null;
  const ultimoDoExemplo = Math.max(...e.lancamentos.filter((l) => ehDoExemplo(l.id)).map((l) => Date.parse(l.criadoEm)));
  // Sem nenhum lançamento do exemplo para comparar, não dá para saber de quem é: o do exemplo nunca pode ir junto.
  return Number.isFinite(ultimoDoExemplo) && Date.parse(e.ajuste.definidoEm) > ultimoDoExemplo ? e.ajuste : null;
}

const categoriasMudaram = (c: Categoria[]) => JSON.stringify(c) !== JSON.stringify(CATEGORIAS_INICIAIS);

/** Há algo da pessoa para levar? Sem nada, "Começar com meus dados" sai direto. */
export function temAlgoDaPessoa(d: DadosDaPessoa): boolean {
  return d.ajuste !== null || d.lancamentos.length > 0 || d.contas.length > 0 || d.metas.length > 0 || categoriasMudaram(d.categorias);
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** "2 lançamentos, 1 meta e mudanças nas categorias": o que o aviso diz que é da pessoa. */
export function resumoDaPessoa(d: DadosDaPessoa): string {
  const partes = [
    d.lancamentos.length > 0 && contar(d.lancamentos.length, 'lançamento', 'lançamentos'),
    d.contas.length > 0 && contar(d.contas.length, 'conta fixa', 'contas fixas'),
    d.metas.length > 0 && contar(d.metas.length, 'meta', 'metas'),
    categoriasMudaram(d.categorias) && 'mudanças nas categorias',
    d.ajuste && 'o saldo que você informou',
  ].filter((p): p is string => Boolean(p));
  return partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : (partes[0] ?? '');
}
