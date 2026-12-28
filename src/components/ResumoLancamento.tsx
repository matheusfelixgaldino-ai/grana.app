import { CalendarCheck, PiggyBank, Plus } from 'lucide-react';
import { IconeCategoria } from '@/components/IconeCategoria';
import type { Categoria } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel } from '@/lib/categorias/regras';
import { formatarDataCurta } from '@/lib/datas';
import type { Lancamento } from '@/lib/folego/tipos';

/**
 * Lado esquerdo de uma linha de lançamento (Histórico e "Últimos lançamentos"): ícone, descrição
 * e "Categoria · data". O mesmo padrão de "Onde mais foi este mês" (ícone de 40px no tom da categoria).
 * Sem categoria: entradas ganham um "+" em menta, a cor das entradas; pagamentos de conta fixa, um ícone neutro;
 * dinheiro guardado para uma meta, o cofrinho, também neutro.
 * No Início (`agrupado`), a data fica no título do dia, não na linha, e o ícone é quadrado.
 */
export function ResumoLancamento({ lancamento: l, categorias, agrupado = false }: { lancamento: Lancamento; categorias: Categoria[]; agrupado?: boolean }) {
  const categoria = ehGastoVariavel(l) ? categoriaDe(l, categorias) : null;
  const entrada = l.tipo === 'entrada';
  return (
    <div className="flex min-w-0 items-center gap-3">
      {categoria ? (
        <IconeCategoria categoria={categoria} quadrado={agrupado} />
      ) : (
        <span
          aria-hidden="true"
          className={`inline-flex size-10 shrink-0 items-center justify-center ${agrupado ? 'rounded-[14px]' : 'rounded-full'} ${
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
        {/* Dois blocos: se não cabem juntos, a data desce inteira. O "·" abre o bloco da data e, no começo
            de uma linha, cai na margem negativa, fora da área visível: nunca fica solto. */}
        <span data-meta className="block overflow-hidden text-[0.8125rem] text-texto-suave">
          <span className="-ml-3 flex flex-wrap">
            <span className="pl-3 [overflow-wrap:anywhere]">{categoria ? categoria.nome : entrada ? 'Entrada' : l.metaId ? 'Meta' : 'Conta fixa'}</span>
            {!agrupado && (
              <span className="flex whitespace-nowrap">
                <span aria-hidden="true" className="w-3 text-center">
                  ·
                </span>
                <span>{formatarDataCurta(l.data)}</span>
              </span>
            )}
          </span>
        </span>
      </div>
    </div>
  );
}
