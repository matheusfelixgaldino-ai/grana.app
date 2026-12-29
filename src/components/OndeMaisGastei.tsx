'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { IconeCategoria } from '@/components/IconeCategoria';
import { botaoFantasma, cartaoInicio, tituloSecao } from '@/components/estilos';
import type { ItemResumo } from '@/lib/categorias/resumo';
import type { DataISO } from '@/lib/datas';
import { formatarBRL } from '@/lib/dinheiro';
import { useBarras } from '@/lib/movimento/inicio';
import { resumirOrcamento, type ResumoOrcamento } from '@/lib/orcamento/calculo';
import { fraseInicio } from '@/lib/orcamento/textos';
import { FraseOrcamento } from './FraseOrcamento';

const porcento = (parte: number) => `${Math.round(parte * 100)}% dos gastos`;

/** Segunda linha de cada categoria: a parte dos gastos ou, com orçamento, a frase dele (Fase 4). */
function Detalhe({ parte, orcamento }: { parte: number; orcamento: ResumoOrcamento | null }) {
  if (!orcamento) return <span className="text-[0.8125rem] text-texto-suave">{porcento(parte)}</span>;
  return (
    <FraseOrcamento estado={orcamento.estado} className="text-[0.8125rem]">
      {fraseInicio(orcamento)}
    </FraseOrcamento>
  );
}

export function OndeMaisGastei({
  itens,
  hoje,
  limite = 3,
  temMetas = false,
  className = '',
}: {
  itens: ItemResumo[];
  hoje: DataISO;
  limite?: number;
  /** Quem tem meta também guarda dinheiro, que fica fora desta lista: a legenda diz isso. */
  temMetas?: boolean;
  className?: string;
}) {
  const [todas, setTodas] = useState(false);
  const maior = itens[0]?.total ?? 0;
  const comOrcamento = itens.map((i) => {
    const orcamento = i.categoria.orcamento ? resumirOrcamento(i.categoria.orcamento, i.total, hoje) : null;
    // Uma proporção só, para o tamanho na tela e para a animação: a parte usada do orçamento ou, sem ele, a comparação com a maior.
    return { ...i, orcamento, barra: orcamento ? Math.min(orcamento.parteUsada, 1) : i.total / maior };
  });
  // As maiores, mais toda categoria com aviso de orçamento: um aviso nunca fica escondido em "Ver todas".
  const resumida = comOrcamento.filter((i, n) => n < limite || (i.orcamento && i.orcamento.estado !== 'sem-aviso'));
  const visiveis = todas ? comOrcamento : resumida;
  const lista = useRef<HTMLUListElement>(null);
  useBarras(lista, new Map(comOrcamento.map((i) => [i.categoria.id, i.barra])));

  return (
    <section aria-labelledby="onde-mais-foi" className={`${cartaoInicio} flex flex-col gap-3 ${className}`}>
      <div className="flex flex-col gap-1">
        <h2 id="onde-mais-foi" className={tituloSecao}>
          Onde mais foi este mês
        </h2>
        {itens.length > 0 && (
          <p className="text-[0.8125rem] text-texto-suave">{temMetas ? 'Sem contar contas fixas e metas.' : 'Sem contar as contas fixas.'}</p>
        )}
      </div>
      {itens.length === 0 ? (
        <p className="max-w-[60ch] text-texto-suave">
          Nenhum gasto do dia a dia este mês ainda. Quando você registrar um, aparece aqui onde o dinheiro mais foi.
        </p>
      ) : (
        <>
          <ul ref={lista} id="onde-mais-foi-lista" className="flex flex-col divide-y divide-linha">
            {visiveis.map(({ categoria, total, parte, orcamento, barra }) => (
              <li key={categoria.id}>
                <Link
                  href={`/lancamentos?categoria=${encodeURIComponent(categoria.id)}#historico`}
                  className="-mx-3 my-1 flex min-h-11 items-center gap-3 rounded-[14px] px-3 py-2 transition-colors duration-150 hover:bg-fundo motion-reduce:transition-none"
                >
                  <IconeCategoria categoria={categoria} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{categoria.nome}</span>
                      <span className="valor ml-auto font-semibold">{formatarBRL(total)}</span>
                    </span>
                    <Detalhe parte={parte} orcamento={orcamento} />
                    {/* O trilho é o orçamento inteiro; sem trilho, a barra compara com a maior categoria do mês. Os valores já estão escritos (DESIGN.md › Gráficos). */}
                    <span aria-hidden="true" data-parte={orcamento ? 'trilho' : undefined} className={`mt-2 block rounded-r-[4px] ${orcamento ? 'bg-linha' : ''}`}>
                      <span
                        data-parte="barra"
                        data-barra={categoria.id}
                        className="block h-2 min-w-1 rounded-r-[4px] bg-serie"
                        style={{ width: `${barra * 100}%` }}
                      />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {itens.length > resumida.length && (
            <button
              type="button"
              aria-expanded={todas}
              aria-controls="onde-mais-foi-lista"
              onClick={() => setTodas((t) => !t)}
              className={`${botaoFantasma} -mb-3 -ml-2 self-start`}
            >
              {!todas ? 'Ver todas as categorias' : resumida.length > limite ? 'Mostrar menos' : `Mostrar só as ${limite} maiores`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
