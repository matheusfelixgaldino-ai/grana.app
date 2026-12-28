'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Campo } from '@/components/Campo';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { botaoFantasma, botaoPrimario } from '@/components/estilos';
import { useHoje } from '@/lib/dados/useHoje';
import { mesDe } from '@/lib/datas';
import { parseValorBRL } from '@/lib/dinheiro';
import type { ContaFixa } from '@/lib/folego/tipos';
import { useSurgir } from '@/lib/movimento/inicio';

interface Props {
  /** `pagaEm`: a data do vencimento deste mês, se a conta já saiu do saldo informado. */
  onSalvar(conta: Omit<ContaFixa, 'id'>, pagaEm: string | undefined): void;
  onCancelar(): void;
}

/** Nova conta fixa, no lugar, dentro da seção de Ajustes (sem diálogo). */
export function FormConta({ onSalvar, onCancelar }: Props) {
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [dia, setDia] = useState('');
  const [jaPaga, setJaPaga] = useState(false);
  const [erros, setErros] = useState<{ descricao?: string; valor?: string; dia?: string }>({});
  const form = useRef<HTMLFormElement>(null);
  const campoDescricao = useRef<HTMLInputElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  const campoDia = useRef<HTMLInputElement>(null);
  useSurgir(form);
  useEffect(() => campoDescricao.current?.focus(), []);

  const hoje = useHoje();
  const diaN = Number(dia);
  const diaValido = /^\d{1,2}$/.test(dia) && diaN >= 1 && diaN <= 31;
  // Venceu (ou vence hoje) neste mês: pode já ter saído do saldo informado.
  const podeTerPago = diaValido && diaN <= Number(hoje.slice(8, 10));

  function enviar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(valor);
    const novos = {
      descricao: descricao.trim() ? undefined : 'Dê um nome para a conta',
      valor: centavos === null ? ERRO_VALOR : undefined,
      dia: diaValido ? undefined : 'Escolha um dia entre 1 e 31',
    };
    setErros(novos);
    const primeiro = novos.descricao ? campoDescricao : novos.valor ? campoValor : novos.dia ? campoDia : null;
    if (primeiro) {
      primeiro.current?.focus();
      return;
    }
    const pagaEm = podeTerPago && jaPaga ? `${mesDe(hoje)}-${String(diaN).padStart(2, '0')}` : undefined;
    onSalvar({ descricao: descricao.trim(), valor: centavos!, diaVencimento: diaN }, pagaEm);
  }

  return (
    <form ref={form} onSubmit={enviar} noValidate aria-label="Nova conta" className="flex flex-col gap-5">
      <Campo ref={campoDescricao} id="conta-descricao" label="Descrição" value={descricao} erro={erros.descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Aluguel, internet, academia…" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-4">
        <CampoValor ref={campoValor} id="conta-valor" label="Valor" valor={valor} erro={erros.valor} onChange={(t) => setValor(t)} />
        <Campo
          ref={campoDia}
          id="conta-dia"
          label="Dia do vencimento"
          inputMode="numeric"
          placeholder="Ex.: 10"
          value={dia}
          erro={erros.dia}
          onChange={(e) => setDia(e.target.value)}
        />
      </div>
      {podeTerPago && (
        <div className="flex min-h-12 items-start gap-3">
          <input
            id="conta-ja-paga"
            type="checkbox"
            checked={jaPaga}
            onChange={(e) => setJaPaga(e.target.checked)}
            aria-describedby="conta-ja-paga-dica"
            className="mt-1 size-5 shrink-0 accent-[var(--acao)]"
          />
          <div className="flex flex-col">
            <label htmlFor="conta-ja-paga" className="font-semibold">
              Já paguei este mês
            </label>
            <p id="conta-ja-paga-dica" className="text-[0.8125rem] text-texto-suave">
              Marque se ela já saiu do saldo que você informou.
            </p>
          </div>
        </div>
      )}
      {/* Com fonte muito grande, "Cancelar" desce. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="submit" className={`${botaoPrimario} flex-[1_1_10rem]`}>
          Adicionar conta
        </button>
        <button type="button" onClick={onCancelar} className={`${botaoFantasma} -mr-2`}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
