import { CalendarCheck, PiggyBank, Plus } from 'lucide-react';
import { quadradoIcone } from '@/components/estilos';
import { IconeCategoria } from '@/components/IconeCategoria';
import type { Categoria } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel } from '@/lib/categorias/regras';
import type { Lancamento } from '@/lib/folego/tipos';

/**
 * Lado esquerdo de uma linha de lançamento (Histórico e "Últimos lançamentos"): ícone, descrição e categoria.
 * O mesmo padrão de "Onde mais foi este mês" (ícone de 40px no tom da categoria). A data fica no título do dia.
 * Sem categoria: entradas ganham um "+" em menta, a cor das entradas; pagamentos de conta fixa, um ícone neutro;
 * dinheiro guardado para uma meta, o cofrinho, também neutro.
 */
export function ResumoLancamento({
  lancamento: l,
  categorias,
  idDetalhe,
}: {
  lancamento: Lancamento;
  categorias: Categoria[];
  /** Id da segunda linha, para o botão da linha usá-la como descrição acessível. */
  idDetalhe?: string;
}) {
  const categoria = ehGastoVariavel(l) ? categoriaDe(l, categorias) : null;
  const entrada = l.tipo === 'entrada';
  return (
    <div className="flex min-w-0 items-center gap-3">
      {categoria ? (
        <IconeCategoria categoria={categoria} />
      ) : (
        <span
          aria-hidden="true"
          className={`${quadradoIcone} ${
            entrada ? 'bg-folgado-tint text-folgado-ink' : 'bg-fundo text-texto-suave'
          }`}
        >
          {entrada ? (
            <Plus size={20} strokeWidth={2} />
          ) : l.metaId ? (
            <PiggyBank size={20} strokeWidth={2} />
          ) : (
            <CalendarCheck size={20} strokeWidth={2} />
          )}
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="font-semibold [overflow-wrap:anywhere]">{l.descricao}</span>
        <span id={idDetalhe} className="text-[0.8125rem] text-texto-suave [overflow-wrap:anywhere]">
          {categoria ? categoria.nome : entrada ? 'Entrada' : l.metaId ? 'Meta' : 'Conta fixa'}
        </span>
      </div>
    </div>
  );
}
