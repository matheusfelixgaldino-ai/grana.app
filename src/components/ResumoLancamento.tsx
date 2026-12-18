import { CalendarCheck, Plus } from 'lucide-react';
import { IconeCategoria } from '@/components/IconeCategoria';
import type { Categoria } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel } from '@/lib/categorias/regras';
import { formatarDataCurta } from '@/lib/datas';
import type { Lancamento } from '@/lib/folego/tipos';

/**
 * Lado esquerdo de uma linha de lançamento (Histórico e "Últimos lançamentos"): ícone, descrição
 * e "Categoria · data". O mesmo padrão de "Onde mais foi este mês" (ícone de 40px no tom da categoria).
 * Sem categoria: entradas ganham um "+" em menta, a cor das entradas; pagamentos de conta fixa, um ícone neutro.
 */
export function ResumoLancamento({ lancamento: l, categorias }: { lancamento: Lancamento; categorias: Categoria[] }) {
  const categoria = ehGastoVariavel(l) ? categoriaDe(l, categorias) : null;
  const entrada = l.tipo === 'entrada';
  return (
    <div className="flex min-w-0 items-center gap-3">
      {categoria ? (
        <IconeCategoria categoria={categoria} />
      ) : (
        <span
          aria-hidden="true"
          className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full ${
            entrada ? 'bg-folgado-tint text-folgado-ink' : 'bg-fundo text-texto-suave'
          }`}
        >
          {entrada ? <Plus size={20} strokeWidth={2} /> : <CalendarCheck size={20} strokeWidth={2} />}
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="font-semibold [overflow-wrap:anywhere]">{l.descricao}</span>
        <span className="text-[0.8125rem] text-texto-suave [overflow-wrap:anywhere]">
          <span>{categoria ? categoria.nome : entrada ? 'Entrada' : 'Conta fixa'}</span>
          <span aria-hidden="true"> · </span>
          <span>{formatarDataCurta(l.data)}</span>
        </span>
      </div>
    </div>
  );
}
