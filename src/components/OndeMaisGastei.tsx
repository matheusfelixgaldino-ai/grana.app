'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightFromLine, ChevronsRight } from 'lucide-react';
import { IconeCategoria } from '@/components/IconeCategoria';
import { botaoFantasma, cartao, tituloSecao } from '@/components/estilos';
import type { ItemResumo } from '@/lib/categorias/resumo';
import type { DataISO } from '@/lib/datas';
import { formatarBRL } from '@/lib/dinheiro';
import { resumirOrcamento, type ResumoOrcamento } from '@/lib/orcamento/calculo';
import { fraseInicio } from '@/lib/orcamento/textos';

const porcento = (parte: number) => `${Math.round(parte * 100)}% dos gastos`;

/**
 * Segunda linha de cada categoria: a parte dos gastos ou, com orçamento, a frase dele (Fase 4). Só texto, sem barra.
 * "Indo rápido" é neutro; só "Passou do orçamento" usa coral, na frase e no ícone, nunca em selo ou fundo.
 */
function Detalhe({ parte, orcamento }: { parte: number; orcamento: ResumoOrcamento | null }) {
  if (!orcamento) return <span className="text-[0.8125rem] text-texto-suave">{porcento(parte)}</span>;
  const Icone = orcamento.estado === 'passou' ? ArrowRightFromLine : orcamento.estado === 'indo-rapido' ? ChevronsRight : null;
  const cor = orcamento.estado === 'passou' ? 'font-semibold text-apertado-ink' : 'text-texto-suave';
  return (
    <span className={`flex items-start gap-1 text-[0.8125rem] ${cor}`}>
      {Icone && <Icone size={14} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />}
      {fraseInicio(orcamento)}
    </span>
  );
}

/**
 * A segunda pergunta do Início (Fase 3, opção B1): onde o dinheiro mais foi neste mês.
 * Secundária ao número do dia: Figtree, sem display, sem barras (que ecoariam a régua).
 * As 3 maiores; "Ver todas as categorias" abre o resto no lugar. Cada linha leva ao histórico filtrado.
 */
export function OndeMaisGastei({ itens, hoje, limite = 3 }: { itens: ItemResumo[]; hoje: DataISO; limite?: number }) {
  const [todas, setTodas] = useState(false);
  const comOrcamento = itens.map((i) => ({
    ...i,
    orcamento: i.categoria.orcamento ? resumirOrcamento(i.categoria.orcamento, i.total, hoje) : null,
  }));
  // As maiores, mais toda categoria com aviso de orçamento: um aviso nunca fica escondido em "Ver todas".
  const resumida = comOrcamento.filter((i, n) => n < limite || (i.orcamento && i.orcamento.estado !== 'sem-aviso'));
  const visiveis = todas ? comOrcamento : resumida;

  return (
    <section aria-labelledby="onde-mais-foi" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="onde-mais-foi" className={tituloSecao}>
          Onde mais foi este mês
        </h2>
        {itens.length > 0 && <p className="text-[0.8125rem] text-texto-suave">Sem contar as contas fixas.</p>}
      </div>
      {itens.length === 0 ? (
        <p className="max-w-[60ch] text-texto-suave">
          Nenhum gasto do dia a dia este mês ainda. Quando você registrar um, aparece aqui onde o dinheiro mais foi.
        </p>
      ) : (
        <>
          <ul id="onde-mais-foi-lista" className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
            {visiveis.map(({ categoria, total, parte, orcamento }) => (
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
              className={`${botaoFantasma} -ml-2 self-start`}
            >
              {!todas ? 'Ver todas as categorias' : resumida.length > limite ? 'Mostrar menos' : `Mostrar só as ${limite} maiores`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
