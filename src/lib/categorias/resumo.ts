import { mesDe, type DataISO } from '@/lib/datas';
import type { Lancamento } from '@/lib/folego/tipos';
import type { Categoria } from './catalogo';
import { categoriaDe, ehGastoVariavel } from './regras';

export interface ItemResumo {
  categoria: Categoria;
  /** Centavos. */
  total: number;
  /** Parte do total de gastos do mês, de 0 a 1. */
  parte: number;
}

/**
 * Onde o dinheiro mais foi neste mês: gastos variáveis do mês de `hoje` até hoje, por categoria.
 * Pagamentos de conta fixa ficam fora (já saem do cálculo antes da divisão por dia).
 * Do maior para o menor; empate pelo nome.
 */
export function ondeMaisGastei(lancamentos: Lancamento[], categorias: Categoria[], hoje: DataISO): ItemResumo[] {
  const mes = mesDe(hoje);
  const totais = new Map<string, { categoria: Categoria; total: number }>();
  let soma = 0;
  for (const l of lancamentos) {
    if (!ehGastoVariavel(l) || l.data > hoje || mesDe(l.data) !== mes) continue;
    const categoria = categoriaDe(l, categorias);
    const item = totais.get(categoria.id) ?? { categoria, total: 0 };
    item.total += l.valor;
    totais.set(categoria.id, item);
    soma += l.valor;
  }
  return [...totais.values()]
    .map((i) => ({ ...i, parte: i.total / soma }))
    .sort((a, b) => b.total - a.total || a.categoria.nome.localeCompare(b.categoria.nome, 'pt-BR'));
}
