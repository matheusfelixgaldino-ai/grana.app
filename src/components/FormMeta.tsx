'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Campo } from '@/components/Campo';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { botaoFantasma, botaoPrimario } from '@/components/estilos';
import { parseValorBRL } from '@/lib/dinheiro';
import type { Meta } from '@/lib/folego/tipos';
import { useSurgir } from '@/lib/movimento/inicio';

const emReais = (centavos?: number) =>
  centavos ? (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';

export interface DadosMeta {
  nome: string;
  valorMensal: number;
  alvo: number | undefined;
  jaGuardou: boolean;
}

interface Props {
  /** Meta em edição; sem ela, o formulário cria uma nova. */
  meta?: Meta;
  onSalvar(dados: DadosMeta): void;
  onCancelar(): void;
  onExcluir?(): void;
}

/** Criar ou editar meta de economia, no lugar, dentro da seção de Ajustes (sem diálogo). */
export function FormMeta({ meta, onSalvar, onCancelar, onExcluir }: Props) {
  const id = useId();
  const [nome, setNome] = useState(meta?.nome ?? '');
  const [valor, setValor] = useState(emReais(meta?.valorMensal));
  const [alvo, setAlvo] = useState(emReais(meta?.alvo));
  const [jaGuardou, setJaGuardou] = useState(false);
  const [erros, setErros] = useState<{ nome?: string; valor?: string; alvo?: string }>({});
  const campoNome = useRef<HTMLInputElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  const campoAlvo = useRef<HTMLInputElement>(null);

  const form = useRef<HTMLFormElement>(null);
  useSurgir(form);
  useEffect(() => campoNome.current?.focus(), []);

  function salvar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(valor);
    // Alvo vazio é "sem alvo"; só um valor digitado e inválido impede salvar.
    const centavosAlvo = alvo.trim() ? parseValorBRL(alvo) : undefined;
    const novos = {
      nome: nome.trim() ? undefined : 'Dê um nome para a meta',
      valor: centavos === null || centavos <= 0 ? ERRO_VALOR : undefined,
      alvo: centavosAlvo === null ? ERRO_VALOR : undefined,
    };
    setErros(novos);
    const primeiro = novos.nome ? campoNome : novos.valor ? campoValor : novos.alvo ? campoAlvo : null;
    if (primeiro) {
      primeiro.current?.focus();
      return;
    }
    onSalvar({ nome: nome.trim(), valorMensal: centavos!, alvo: centavosAlvo ?? undefined, jaGuardou: !meta && jaGuardou });
  }

  return (
    <form ref={form} onSubmit={salvar} noValidate aria-label={meta ? `Editar ${meta.nome}` : 'Nova meta'} className="flex flex-col gap-5">
      <Campo
        ref={campoNome}
        id={`${id}-nome`}
        label="Nome"
        value={nome}
        erro={erros.nome}
        autoComplete="off"
        placeholder="Viagem, reserva, celular novo…"
        onChange={(e) => {
          setNome(e.target.value);
          setErros((x) => ({ ...x, nome: undefined }));
        }}
      />
      <CampoValor
        ref={campoValor}
        id={`${id}-valor`}
        label="Quanto guardar por mês"
        valor={valor}
        erro={erros.valor}
        onChange={(t) => {
          setValor(t);
          setErros((x) => ({ ...x, valor: undefined }));
        }}
      />
      <CampoValor
        ref={campoAlvo}
        id={`${id}-alvo`}
        label="Quanto quer juntar (opcional)"
        valor={alvo}
        erro={erros.alvo}
        onChange={(t) => {
          setAlvo(t);
          setErros((x) => ({ ...x, alvo: undefined }));
        }}
      />
      {!meta && (
        <div className="flex min-h-12 items-start gap-3">
          <input
            id={`${id}-ja`}
            type="checkbox"
            checked={jaGuardou}
            onChange={(e) => setJaGuardou(e.target.checked)}
            aria-describedby={`${id}-ja-dica`}
            className="mt-1 size-5 shrink-0 accent-[var(--acao)]"
          />
          <div className="flex flex-col">
            <label htmlFor={`${id}-ja`} className="font-semibold">
              Já guardei este mês
            </label>
            <p id={`${id}-ja-dica`} className="text-[0.8125rem] text-texto-suave">
              Marque se esse valor já saiu do saldo que você informou.
            </p>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <button type="submit" className={botaoPrimario}>
          Salvar meta
        </button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={onCancelar} className={`${botaoFantasma} -ml-2`}>
            Cancelar
          </button>
          {onExcluir && (
            <button
              type="button"
              onClick={onExcluir}
              className="-mr-2 min-h-12 rounded-[10px] px-2 font-semibold text-texto-suave underline-offset-4 hover:text-texto hover:underline"
            >
              Excluir meta
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
