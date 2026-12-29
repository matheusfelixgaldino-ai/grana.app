'use client';

import type { ChangeEvent, Ref } from 'react';
import { parseSaldoBRL, parseValorBRL } from '@/lib/dinheiro';
import { Campo } from './Campo';

export const ERRO_VALOR = 'Digite um valor, por exemplo 12,50';

export interface PropsCampoValor {
  id: string;
  label: string;
  /** Texto digitado; quem usa converte com parseValorBRL na hora de salvar. */
  valor: string;
  onChange(texto: string, centavos: number | null): void;
  erro?: string | null;
  dica?: string;
  /** Campo de saldo: aceita também zero e negativo (parseSaldoBRL). */
  saldo?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/** O que todo campo de valor faz: teclado decimal e formatação ao sair do campo. */
export function entradaDeValor(valor: string, onChange: PropsCampoValor['onChange'], saldo = false) {
  const ler = (texto: string) => (saldo ? parseSaldoBRL(texto) : parseValorBRL(texto));
  return {
    inputMode: 'decimal' as const,
    autoComplete: 'off',
    placeholder: '0,00',
    value: valor,
    onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value, ler(e.target.value)),
    onBlur: () => {
      const c = ler(valor);
      if (c !== null) onChange((c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), c);
    },
  };
}

/** Campo em BRL: teclado decimal, "R$" fixo, formata ao sair do campo. */
export function CampoValor({ id, label, valor, onChange, erro, dica, saldo, ref }: PropsCampoValor) {
  return (
    <Campo
      id={id}
      label={label}
      erro={erro}
      dica={dica}
      ref={ref}
      prefixo="R$"
      {...entradaDeValor(valor, onChange, saldo)}
      className="valor"
    />
  );
}
