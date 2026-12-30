'use client';

import { CircleAlert } from 'lucide-react';
import type { InputHTMLAttributes, ReactNode, Ref } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string;
  label: string;
  erro?: string | null;
  /** Texto de apoio sob o campo, lido junto com ele (aria-describedby). */
  dica?: string;
  prefixo?: ReactNode;
  /** Rótulo à esquerda e campo à direita; se não couberem, o campo desce. */
  emLinha?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/** Campo com rótulo sempre visível e erro ligado por aria-describedby (DESIGN.md › Inputs / Fields). */
export function Campo({ id, label, erro, dica, prefixo, emLinha = false, className = '', ref, ...input }: Props) {
  const idErro = `${id}-erro`;
  const idDica = `${id}-dica`;
  const descricao = [erro && idErro, dica && idDica].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`flex gap-1.5 ${emLinha ? 'flex-wrap items-center justify-between gap-x-4' : 'flex-col'} ${className}`}>
      <label htmlFor={id} className="text-[0.8125rem] font-semibold leading-[1.3] text-texto">
        {label}
      </label>
      <div
        className={`flex min-h-[3.25rem] items-stretch gap-2 rounded-[14px] border bg-superficie px-4 focus-within:border-2 focus-within:border-foco focus-within:px-[15px] focus-within:shadow-[0_0_0_3px_var(--secundario-fundo)] ${emLinha ? 'max-w-full min-w-[min(9.5rem,100%)] lg:basis-[11.5rem]' : ''} ${
          erro ? 'border-apertado-ink' : 'border-linha-forte'
        }`}
      >
        {prefixo && <span className="self-center text-texto-suave">{prefixo}</span>}
        <input
          id={id}
          ref={ref}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descricao}
          className="min-w-0 flex-1 self-stretch bg-transparent text-texto outline-none placeholder:text-texto-suave"
          {...input}
        />
      </div>
      {dica && (
        <p id={idDica} className="text-[0.8125rem] text-texto-suave">
          {dica}
        </p>
      )}
      {erro && <MensagemErro id={idErro}>{erro}</MensagemErro>}
    </div>
  );
}

/** Erro sob o campo, ligado a ele por aria-describedby. */
export function MensagemErro({ id, noBloco = false, children }: { id: string; /** Sobre o cartão roxo. */ noBloco?: boolean; children: ReactNode }) {
  return (
    <p id={id} className={`flex items-center gap-1.5 text-[0.8125rem] font-semibold ${noBloco ? 'text-bloco-apertado' : 'text-apertado-ink'}`}>
      <CircleAlert size={16} aria-hidden="true" className="shrink-0" />
      {children}
    </p>
  );
}
