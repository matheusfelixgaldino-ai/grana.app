'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { botaoFantasma, cartaoInicio, tituloSecao } from '@/components/estilos';
import { ResumoLancamento } from '@/components/ResumoLancamento';
import type { Categoria } from '@/lib/categorias/catalogo';
import { maisRecentes } from '@/lib/dados/ordenar';
import { formatarDataCurta, somarDias, type DataISO } from '@/lib/datas';
import { formatarBRL } from '@/lib/dinheiro';
import type { Lancamento } from '@/lib/folego/tipos';
import { useLinhasNovas } from '@/lib/movimento/inicio';

/** "Hoje, 27/12", "Ontem, 26/12" e, para os demais dias, só a data. */
function tituloDoDia(data: DataISO, hoje: DataISO): string {
  const curta = formatarDataCurta(data);
  if (data === hoje) return `Hoje, ${curta}`;
  if (data === somarDias(hoje, -1)) return `Ontem, ${curta}`;
  return curta;
}

/** Os lançamentos mais recentes no Início, agrupados por dia, só para consulta. */
export function UltimosLancamentos({
  lancamentos,
  categorias,
  hoje,
  limite = 5,
  className = '',
}: {
  lancamentos: Lancamento[];
  categorias: Categoria[];
  hoje: DataISO;
  limite?: number;
  className?: string;
}) {
  const recentes = maisRecentes(lancamentos).slice(0, limite);
  const porDia = [...new Set(recentes.map((l) => l.data))].map((data) => ({ data, itens: recentes.filter((l) => l.data === data) }));
  const cartao = useRef<HTMLElement>(null);
  useLinhasNovas(cartao, recentes.map((l) => l.id));
  return (
    <section ref={cartao} aria-labelledby="ultimos-lancamentos" className={`${cartaoInicio} flex flex-col gap-3 ${className}`}>
      <h2 id="ultimos-lancamentos" className={tituloSecao}>
        Últimos lançamentos
      </h2>
      {recentes.length === 0 ? (
        <div className="flex flex-col items-start gap-1">
          <p className="max-w-[60ch] text-texto-suave">
            Nenhum lançamento ainda. Quando você registrar um gasto ou uma entrada, ele aparece aqui.
          </p>
          <Link href="/lancamentos" className={`${botaoFantasma} -ml-2`}>
            Registrar o primeiro gasto
          </Link>
        </div>
      ) : (
        <>
          {porDia.map(({ data, itens }) => (
            <div key={data} className="mt-1">
              <h3 id={`dia-${data}`} className="text-[0.8125rem] leading-[1.3] font-semibold text-texto-suave">
                {tituloDoDia(data, hoje)}
              </h3>
              <ul aria-labelledby={`dia-${data}`} className="flex flex-col divide-y divide-linha">
                {itens.map((l) => (
                  <li key={l.id} data-lancamento={l.id} className="flex items-center justify-between gap-3 py-3">
                    <ResumoLancamento lancamento={l} categorias={categorias} agrupado />
                    <span className={`valor shrink-0 font-semibold ${l.tipo === 'entrada' ? 'text-folgado-ink' : ''}`}>
                      {l.tipo === 'gasto' ? '−' : '+'}
                      {formatarBRL(l.valor)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <Link href="/lancamentos" className={`${botaoFantasma} -mb-3 -ml-2 self-start`}>
            Ver todos os lançamentos
          </Link>
        </>
      )}
    </section>
  );
}
