'use client';

import type { Ref } from 'react';
import { parseValorBRL } from '@/lib/dinheiro';
import { Campo } from './Campo';

export const ERRO_VALOR = 'Digite um valor, por exemplo 12,50';

interface Props {
  id: string;
  label: string;
  /** Texto digitado; quem usa converte com parseValorBRL na hora de salvar. */
  valor: string;
  onChange(texto: string, centavos: number | null): void;
  erro?: string | null;
  dica?: string;
  ref?: Ref<HTMLInputElement>;
}

/** Campo em BRL: teclado decimal, "R$" fixo, formata ao sair do campo. */
export function CampoValor({ id, label, valor, onChange, erro, dica, ref }: Props) {
  return (
    <Campo
      id={id}
      label={label}
      erro={erro}
      dica={dica}
      ref={ref}
      prefixo="R$"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0,00"
      value={valor}
      onChange={(e) => onChange(e.target.value, parseValorBRL(e.target.value))}
      onBlur={() => {
        const c = parseValorBRL(valor);
        if (c !== null) {
          onChange((c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), c);
        }
      }}
      className="valor"
    />
  );
}
