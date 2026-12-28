'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { CartaoSecao } from '@/components/CartaoSecao';
import { useDesfazer } from '@/components/Desfazer';
import { botaoSecundario, formNovo, listaSecao, quadradoIcone } from '@/components/estilos';
import { FormConta } from '@/components/FormConta';
import { ValorComRemover } from '@/components/ValorComRemover';
import { useGrana } from '@/lib/dados/store';
import { formatarBRL } from '@/lib/dinheiro';
import { encurtar } from '@/lib/texto';

/** Ajustes › Contas fixas: lista, remover (com Desfazer) e "Nova conta", que abre o formulário no lugar. */
export function SecaoContas() {
  const { contas, adicionarConta, removerConta, restaurarConta } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const [aberto, setAberto] = useState(false);
  const botaoNova = useRef<HTMLButtonElement>(null);
  const devolverFoco = useRef(false);

  // Fechar devolve o foco a "Nova conta", depois que o botão volta à tela.
  useEffect(() => {
    if (aberto || !devolverFoco.current) return;
    devolverFoco.current = false;
    botaoNova.current?.focus();
  }, [aberto]);
  function fechar() {
    devolverFoco.current = true;
    setAberto(false);
  }

  return (
    <CartaoSecao id="secao-contas" titulo="Contas fixas" apoio="Aluguel, internet, celular: o que sai todo mês. Elas são descontadas antes do R$ por dia.">
      {contas.length > 0 && (
        <ul className={listaSecao}>
          {contas.map((c) => (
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
              <ValorComRemover
                nome={c.descricao}
                onRemover={() => {
                  removerConta(c.id);
                  oferecerDesfazer(`"${encurtar(c.descricao)}" removida`, () => restaurarConta(c), 'remocao');
                }}
              >
                {formatarBRL(c.valor)}
              </ValorComRemover>
            </li>
          ))}
        </ul>
      )}
      {aberto ? (
        <div className={contas.length > 0 ? formNovo : ''}>
          <FormConta
            onSalvar={(conta, pagaEm) => {
              adicionarConta(conta, { pagaEm });
              fechar();
            }}
            onCancelar={fechar}
          />
        </div>
      ) : (
        <button ref={botaoNova} type="button" onClick={() => setAberto(true)} className={botaoSecundario}>
          Nova conta
        </button>
      )}
    </CartaoSecao>
  );
}
