'use client';

import { useRef, type CSSProperties } from 'react';
import { MensagemErro } from './Campo';
import { entradaDeValor, type PropsCampoValor } from './CampoValor';

/** Largura do texto em em, nas medidas da Bricolage 700 (opsz 96): o CSS encolhe valores longos até caberem. */
export const larguraEmEm = (texto: string) => [...texto].reduce((s, c) => s + (/[.,]/.test(c) ? 0.24 : 0.6), 0.1).toFixed(2);

const CORES = {
  comum: {
    caixa: 'bg-fundo focus-within:border-foco focus-within:shadow-[inset_0_0_0_1px_var(--foco),0_0_0_3px_var(--secundario-fundo)]',
    borda: 'border-linha-forte',
    erro: 'border-apertado-ink',
    rotulo: 'text-texto',
    apoio: 'text-texto-suave',
    numero: 'text-texto placeholder:text-texto-suave',
  },
  bloco: {
    caixa: 'bg-bloco-trilho focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-bloco-numero',
    borda: 'border-bloco-texto-suave',
    erro: 'border-bloco-apertado',
    rotulo: 'text-bloco-texto-suave',
    apoio: 'text-bloco-texto-suave',
    numero: 'text-bloco-numero placeholder:text-bloco-texto-suave',
  },
};

/**
 * O valor que a tela pede (DESIGN.md › Campo de valor em destaque): rótulo dentro, número em display. `noBloco`: sobre
 * o cartão roxo, no primeiro saldo.
 */
export function CampoValorDestaque({ id, label, valor, onChange, erro, saldo, noBloco = false }: Omit<PropsCampoValor, 'ref' | 'dica'> & { noBloco?: boolean }) {
  const cor = CORES[noBloco ? 'bloco' : 'comum'];
  const campo = useRef<HTMLInputElement>(null);
  const idErro = `${id}-erro`;
  return (
    <div className="flex flex-col gap-1.5">
      {/* A caixa inteira leva ao campo, como um campo comum: o rótulo e o "R$" ficam dentro dela. */}
      <div
        onClick={() => campo.current?.focus()}
        className={`@container flex min-h-[5.25rem] cursor-text flex-col justify-center rounded-[22px] border py-2 ${cor.caixa} ${erro ? cor.erro : cor.borda}`}
      >
        <label htmlFor={id} className={`block px-4 text-[0.8125rem] leading-[1.3] font-semibold ${cor.rotulo}`}>
          {label}
        </label>
        <div className="flex items-baseline gap-2 px-4" style={{ '--larg': larguraEmEm(valor || '0,00') } as CSSProperties}>
          <span className={`text-[1.25rem] leading-none ${cor.apoio}`}>R$</span>
          <input
            id={id}
            ref={campo}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? idErro : undefined}
            className={`valor-destaque min-w-0 flex-1 bg-transparent font-display font-bold outline-none ${cor.numero}`}
            {...entradaDeValor(valor, onChange, saldo)}
          />
        </div>
      </div>
      {erro && <MensagemErro id={idErro} noBloco={noBloco}>{erro}</MensagemErro>}
    </div>
  );
}
