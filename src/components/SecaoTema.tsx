'use client';

import { CartaoSecao } from '@/components/CartaoSecao';
import { opcaoRadio } from '@/components/estilos';
import type { Tema } from '@/lib/tema/config';
import { escolherTema, useEscolhaTema } from '@/lib/tema/useTema';

const OPCOES: { tema: Tema | null; nome: string }[] = [
  { tema: null, nome: 'Igual ao aparelho' },
  { tema: 'claro', nome: 'Claro' },
  { tema: 'escuro', nome: 'Escuro' },
];

/** Ajustes › Tema: o mesmo tema do cabeçalho, com o caminho de volta para seguir o aparelho. */
export function SecaoTema() {
  const escolha = useEscolhaTema();
  return (
    <CartaoSecao id="secao-tema" titulo="Tema">
      <div role="radiogroup" aria-labelledby="secao-tema" className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap">
        {OPCOES.map(({ tema, nome }) => (
          <label key={nome} className={`${opcaoRadio} px-3 ${tema ? 'lg:flex-[1_1_6rem]' : 'col-span-2 lg:flex-[1.6_1_11rem]'}`}>
            <input
              type="radio"
              name="tema"
              checked={escolha === tema}
              onChange={(e) => escolherTema(tema, e.currentTarget.parentElement!)}
              className="sr-only"
            />
            {nome}
          </label>
        ))}
      </div>
    </CartaoSecao>
  );
}
