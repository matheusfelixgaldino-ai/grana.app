'use client';

import { useEffect, useRef, useState } from 'react';
import { FormMeta } from '@/components/FormMeta';
import { useDesfazer } from '@/components/Desfazer';
import { botaoFantasma, botaoSecundario, cartao, tituloSecao } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL, valorFalado } from '@/lib/dinheiro';
import type { Meta } from '@/lib/folego/tipos';
import { guardadaNoMes, puladaNoMes, totalGuardado } from '@/lib/metas/calculo';

/**
 * Progresso até o alvo: medidor neutro, como o do orçamento (trilho `linha`, preenchimento `texto-suave`).
 * Não usa cor de estado: guardar não é bom nem ruim para a régua, e a cor de estado é só dela.
 */
function BarraMeta({ meta, guardado }: { meta: Meta & { alvo: number }; guardado: number }) {
  const parte = Math.min(guardado / meta.alvo, 1);
  return (
    <div
      role="meter"
      aria-label={`Progresso de ${meta.nome}`}
      aria-valuemin={0}
      aria-valuemax={meta.alvo}
      aria-valuenow={Math.min(guardado, meta.alvo)}
      aria-valuetext={`${valorFalado(guardado)} de ${valorFalado(meta.alvo)}`}
      className="mt-2 h-1.5 rounded-[2px] bg-linha"
    >
      <div className="h-full rounded-[2px] bg-texto-suave" style={{ width: `${Number((parte * 100).toFixed(2))}%` }} />
    </div>
  );
}

/** Ajustes › Metas de economia (Fase 5): criar, editar e excluir (com Desfazer), com o progresso de cada uma. */
export function SecaoMetas() {
  const { metas, lancamentos, adicionarMeta, editarMeta, removerMeta, restaurarMeta, guardarMetaPulada } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const hoje = useHoje();
  /** Id em edição, 'nova' para criar, ou null. */
  const [aberto, setAberto] = useState<string | null>(null);
  const botoes = useRef(new Map<string, HTMLButtonElement | null>());
  const focoPendente = useRef<string | null>(null);

  useEffect(() => {
    if (aberto !== null || !focoPendente.current) return;
    botoes.current.get(focoPendente.current)?.focus();
    focoPendente.current = null;
  }, [aberto]);

  /** Fecha o formulário e devolve o foco a quem o abriu, depois que o botão volta à tela. */
  function fechar(focarEm: string) {
    focoPendente.current = focarEm;
    setAberto(null);
  }

  function excluir(meta: Meta) {
    const posicao = metas.findIndex((m) => m.id === meta.id);
    removerMeta(meta.id);
    // Pelo teclado, o aviso puxa o foco para "Desfazer"; senão, ele vai para a vizinha ou para "Nova meta".
    fechar((metas[posicao + 1] ?? metas[posicao - 1])?.id ?? 'nova');
    oferecerDesfazer(`${meta.nome} excluída. O que você guardou continua no histórico.`, () => restaurarMeta(meta, posicao), 'remocao');
  }

  const situacao = (m: Meta) =>
    guardadaNoMes(m, lancamentos, hoje) ? 'guardado este mês' : puladaNoMes(m, hoje) ? 'pulado este mês' : 'falta guardar este mês';

  return (
    <section aria-labelledby="secao-metas" className="flex flex-col gap-3">
      <h2 id="secao-metas" className={tituloSecao}>
        Metas de economia
      </h2>
      <p className="max-w-[60ch] text-texto-suave">
        Separe um valor todo mês para algo seu. Ele sai do cálculo antes do R$ por dia, como uma conta fixa.
      </p>
      {metas.length > 0 && (
        <ul className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
          {metas.map((m) => {
            if (aberto === m.id) {
              return (
                <li key={m.id}>
                  <FormMeta
                    meta={m}
                    onSalvar={({ nome, valorMensal, alvo }) => {
                      editarMeta(m.id, { nome, valorMensal, alvo });
                      fechar(m.id);
                    }}
                    onCancelar={() => fechar(m.id)}
                    onExcluir={() => excluir(m)}
                  />
                </li>
              );
            }
            const guardado = totalGuardado(m.id, lancamentos);
            return (
              <li key={m.id} className="flex flex-col py-3">
                <div className="flex items-start gap-3">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold [overflow-wrap:anywhere]">{m.nome}</span>
                    <span className="text-[0.8125rem] text-texto-suave">
                      {formatarBRL(m.valorMensal)} por mês · {situacao(m)}
                    </span>
                    {/* Pulou e o dinheiro apareceu: a saída fica aqui, porque a meta pulada sai do Início. */}
                    {puladaNoMes(m, hoje) && !guardadaNoMes(m, lancamentos, hoje) && (
                      <button
                        type="button"
                        onClick={() => {
                          guardarMetaPulada(m.id, hoje);
                          // O botão some; o foco fica na mesma linha.
                          botoes.current.get(m.id)?.focus();
                        }}
                        className={`${botaoFantasma} -ml-2 self-start text-[0.8125rem]`}
                      >
                        Guardar mesmo assim<span className="sr-only">: {m.nome}</span>
                      </button>
                    )}
                  </span>
                  <button
                    type="button"
                    ref={(b) => {
                      botoes.current.set(m.id, b);
                    }}
                    aria-label={`Editar ${m.nome}`}
                    onClick={() => setAberto(m.id)}
                    className={`${botaoFantasma} -mr-2 text-[0.8125rem]`}
                  >
                    Editar
                  </button>
                </div>
                {m.alvo ? (
                  <div className="mt-1">
                    <p className="valor text-[0.8125rem] font-semibold">
                      {formatarBRL(guardado)} <span className="whitespace-nowrap">de {formatarBRL(m.alvo)}</span>
                    </p>
                    <BarraMeta meta={{ ...m, alvo: m.alvo }} guardado={guardado} />
                  </div>
                ) : (
                  <p className={`valor mt-1 text-[0.8125rem] ${guardado > 0 ? 'font-semibold' : 'text-texto-suave'}`}>
                    {guardado > 0 ? `${formatarBRL(guardado)} guardados até agora` : 'Nada guardado ainda'}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {aberto === 'nova' ? (
        <div className={cartao}>
          <FormMeta
            onSalvar={({ nome, valorMensal, alvo, jaGuardou }) => {
              adicionarMeta({ nome, valorMensal, ...(alvo !== undefined && { alvo }) }, { guardadaEm: jaGuardou ? hoje : undefined });
              fechar('nova');
            }}
            onCancelar={() => fechar('nova')}
          />
        </div>
      ) : (
        <button
          type="button"
          ref={(b) => {
            botoes.current.set('nova', b);
          }}
          onClick={() => setAberto('nova')}
          className={botaoSecundario}
        >
          Nova meta
        </button>
      )}
    </section>
  );
}
