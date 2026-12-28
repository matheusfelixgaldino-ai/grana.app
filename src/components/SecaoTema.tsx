'use client';

import { cartao, opcaoRadio, tituloSecao } from '@/components/estilos';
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
    <section aria-labelledby="secao-tema" className="flex flex-col gap-3">
      <h2 id="secao-tema" className={tituloSecao}>
        Tema
      </h2>
      <div role="radiogroup" aria-labelledby="secao-tema" className={`${cartao} grid grid-cols-2 gap-2`}>
        {OPCOES.map(({ tema, nome }) => (
          <label key={nome} className={`${opcaoRadio} px-3 ${tema ? '' : 'col-span-2'}`}>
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
    </section>
  );
}
