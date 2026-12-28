'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { botaoFantasma, cartaoLancamentos, tituloSecao } from '@/components/estilos';
import { ResumoLancamento } from '@/components/ResumoLancamento';
import type { Categoria } from '@/lib/categorias/catalogo';
import { maisRecentes } from '@/lib/dados/ordenar';
import { agruparPorDia, primeirosDias, tituloDoDia } from '@/lib/dados/porDia';
import type { DataISO } from '@/lib/datas';
import { formatarBRL } from '@/lib/dinheiro';
import type { Lancamento } from '@/lib/folego/tipos';
import { useLinhaSalva } from '@/lib/movimento/inicio';

const POR_VEZ = 20;

/** O histórico em cartão, agrupado por dia (DESIGN.md › Linha de lançamento). `children` fica logo abaixo do título. */
export function Historico({
  lancamentos,
  categorias,
  hoje,
  salvo,
  vazio,
  onRemover,
  children,
}: {
  lancamentos: Lancamento[];
  categorias: Categoria[];
  hoje: DataISO;
  /** Id do último lançamento salvo no formulário: a linha dele chega da esquerda. */
  salvo: string | null;
  vazio: string;
  onRemover(l: Lancamento): void;
  children?: ReactNode;
}) {
  const [limite, setLimite] = useState(POR_VEZ);
  const todos = maisRecentes(lancamentos);
  const visiveis = primeirosDias(todos, limite);
  const cartao = useRef<HTMLElement>(null);
  useLinhaSalva(cartao, salvo);

  /** O primeiro dos que acabaram de aparecer: recebe o foco, para a leitura continuar dali. */
  const focar = useRef<string | null>(null);
  useEffect(() => {
    if (!focar.current) return;
    cartao.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(focar.current)}"]`)?.focus();
    focar.current = null;
  }, [limite]);
  function mostrarMais() {
    focar.current = todos[visiveis.length].id;
    setLimite(visiveis.length + POR_VEZ);
  }

  return (
    <section ref={cartao} aria-labelledby="titulo-historico" className={`${cartaoLancamentos} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        <h2 id="titulo-historico" className={tituloSecao}>
          Histórico
        </h2>
        {children}
      </div>
      {todos.length === 0 && <p className="-mt-2 max-w-[60ch] text-texto-suave">{vazio}</p>}
      {agruparPorDia(visiveis).map(({ data, itens }) => (
        <div key={data}>
          <h3 id={`historico-${data}`} className="text-[0.8125rem] leading-[1.3] font-semibold text-texto-suave">
            {tituloDoDia(data, hoje, true)}
          </h3>
          <ul aria-labelledby={`historico-${data}`} className="flex flex-col divide-y divide-linha">
            {itens.map((l) => (
              // Com fonte muito grande, o valor e o botão descem juntos para a linha de baixo.
              <li key={l.id} data-parte="registro" data-id={l.id} tabIndex={-1} className="flex min-h-16 flex-wrap items-center gap-x-3 py-2">
                <div className="min-w-0 flex-[1_1_7.5rem]">
                  <ResumoLancamento lancamento={l} categorias={categorias} />
                </div>
                {/* O ícone, e não a área de toque, alinha com a borda do conteúdo do cartão. */}
                <div className="-mr-[15px] ml-auto flex flex-wrap items-center justify-end">
                  <span className={`valor font-semibold whitespace-nowrap ${l.tipo === 'entrada' ? 'text-folgado-ink' : ''}`}>
                    {l.tipo === 'gasto' ? '−' : '+'}
                    {formatarBRL(l.valor)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remover ${l.descricao}`}
                    onClick={() => onRemover(l)}
                    className="flex size-[48px] shrink-0 items-center justify-center rounded-full text-texto-suave -outline-offset-3 transition-colors duration-150 hover:text-texto"
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {visiveis.length < todos.length && (
        <button type="button" onClick={mostrarMais} className={`${botaoFantasma} -my-2 -ml-2 self-start`}>
          Mostrar mais antigos
        </button>
      )}
    </section>
  );
}
