import { Plus } from 'lucide-react';
import { IconeCategoria } from '@/components/IconeCategoria';
import type { Categoria } from '@/lib/categorias/catalogo';
import { categoriaDe } from '@/lib/categorias/regras';
import { formatarDataCurta } from '@/lib/datas';
import type { Lancamento } from '@/lib/folego/tipos';

/**
 * Lado esquerdo de uma linha de lançamento (Histórico e "Últimos lançamentos"): ícone, descrição
 * e "Categoria · data". O mesmo padrão de "Onde mais foi este mês" (ícone de 40px no tom da categoria).
 * Entradas não têm categoria: ganham um "+" em menta, a cor das entradas.
 */
export function ResumoLancamento({ lancamento: l, categorias }: { lancamento: Lancamento; categorias: Categoria[] }) {
  const categoria = l.tipo === 'gasto' ? categoriaDe(l, categorias) : null;
  return (
    <div className="flex min-w-0 items-center gap-3">
      {categoria ? (
        <IconeCategoria categoria={categoria} />
      ) : (
        <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-folgado-tint text-folgado-ink">
          <Plus size={20} strokeWidth={2} aria-hidden="true" />
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="font-semibold [overflow-wrap:anywhere]">{l.descricao}</span>
        <span className="text-[0.8125rem] text-texto-suave [overflow-wrap:anywhere]">
          <span>{categoria ? categoria.nome : 'Entrada'}</span>
          <span aria-hidden="true"> · </span>
          <span>{formatarDataCurta(l.data)}</span>
        </span>
      </div>
    </div>
  );
}
