'use client';

import { useEffect, useRef } from 'react';
import { CalendarCheck } from 'lucide-react';
import { CartaoSecao } from '@/components/CartaoSecao';
import { ItemSumiu } from '@/components/ItemSumiu';
import { useDesfazer } from '@/components/Desfazer';
import { botaoFantasma, botaoSecundario, formNovo, listaSecao, quadradoIcone } from '@/components/estilos';
import { FormConta } from '@/components/FormConta';
import { useGrana } from '@/lib/dados/store';
import { useItemAberto } from '@/lib/useItemAberto';
import { formatarBRL } from '@/lib/dinheiro';
import type { ContaFixa } from '@/lib/folego/tipos';
import { encurtar } from '@/lib/texto';

/** Ajustes › Contas fixas: criar, editar e excluir (com Desfazer), no lugar, como as metas. */
export function SecaoContas() {
  const { contas, adicionarConta, editarConta, removerConta, restaurarConta } = useGrana();
  const oferecerDesfazer = useDesfazer();
  /** Id em edição, 'nova' para criar, ou null. */
  const existe = (id: string) => useGrana.getState().contas.some((x) => x.id === id);
  const botoes = useRef(new Map<string, HTMLButtonElement | null>());
  const { aberto, setAberto, sumiu } = useItemAberto(existe, () => botoes.current.get('nova')?.focus());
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

  function excluir(conta: ContaFixa) {
    const posicao = contas.findIndex((c) => c.id === conta.id);
    removerConta(conta.id);
    // Pelo teclado, o aviso puxa o foco para "Desfazer"; senão, ele vai para a vizinha ou para "Nova conta".
    fechar((contas[posicao + 1] ?? contas[posicao - 1])?.id ?? 'nova');
    oferecerDesfazer(`"${encurtar(conta.descricao)}" excluída`, () => restaurarConta(conta), 'remocao');
  }

  return (
    <CartaoSecao id="secao-contas" titulo="Contas fixas" apoio="Aluguel, internet, celular: o que sai todo mês. Elas são descontadas antes do R$ por dia.">
      <ItemSumiu texto={sumiu && 'Esta conta não existe mais. Ela pode ter sido excluída em outra aba.'} />
      {contas.length > 0 && (
        <ul className={listaSecao}>
          {contas.map((c) =>
            aberto === c.id ? (
              <li key={c.id} className="py-4">
                <FormConta
                  conta={c}
                  onSalvar={(dados) => {
                    editarConta(c.id, dados);
                    // Excluída em outra aba um instante antes: o formulário fecha com o aviso.
                    if (!existe(c.id)) return;
                    fechar(c.id);
                  }}
                  onCancelar={() => fechar(c.id)}
                  onExcluir={() => excluir(c)}
                />
              </li>
            ) : (
              <li key={c.id} className="flex min-h-16 flex-wrap items-center gap-x-3 py-2">
                <div className="flex min-w-0 flex-[1_1_7.5rem] items-center gap-3">
                  <span aria-hidden="true" className={`${quadradoIcone} bg-fundo text-texto-suave`}>
                    <CalendarCheck size={20} strokeWidth={2} />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="font-semibold [overflow-wrap:anywhere]">{c.descricao}</span>
                    <span className="text-[0.8125rem] text-texto-suave">dia {c.diaVencimento}</span>
                  </div>
                </div>
                {/* Com fonte muito grande, valor e botão descem; se nem assim couberem lado a lado, "Editar" fica embaixo. */}
                <div className="ml-auto flex flex-wrap items-center justify-end gap-x-1">
                  <span className="valor font-semibold whitespace-nowrap">{formatarBRL(c.valor)}</span>
                  <button
                    type="button"
                    ref={(b) => {
                      botoes.current.set(c.id, b);
                    }}
                    aria-label={`Editar ${c.descricao}`}
                    onClick={() => setAberto(c.id)}
                    className={`${botaoFantasma} -mr-2 text-[0.8125rem]`}
                  >
                    Editar
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
      {aberto === 'nova' ? (
        <div className={contas.length > 0 ? formNovo : ''}>
          <FormConta
            onSalvar={(conta, pagaEm) => {
              adicionarConta(conta, { pagaEm });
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
          Nova conta
        </button>
      )}
    </CartaoSecao>
  );
}
