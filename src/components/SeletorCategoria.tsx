'use client';

import { useId } from 'react';
import { IconeCategoria } from '@/components/IconeCategoria';
import type { Categoria } from '@/lib/categorias/catalogo';

interface Props {
  categorias: Categoria[];
  /** Id marcado: a escolha da pessoa, a sugestão ou "Outros". */
  valor: string;
  /** Id sugerido pela descrição, enquanto a pessoa não escolheu nada. */
  sugerida: string | null;
  onChange(id: string): void;
}

/**
 * Fileira de categorias do registro de gasto (opção A1 da Fase 3): todas visíveis, um toque escolhe.
 * Grupo de rádio nativo, então as setas trocam a escolha. Cada opção tem ícone + nome e pelo menos 44px.
 */
export function SeletorCategoria({ categorias, valor, sugerida, onChange }: Props) {
  const id = useId();
  const idRotulo = `${id}-rotulo`;
  const nomeSugerida = sugerida ? categorias.find((c) => c.id === sugerida)?.nome : undefined;

  return (
    <div role="radiogroup" aria-labelledby={idRotulo} className="flex flex-col gap-2">
      {/* A sugestão mora na linha do rótulo, que já existe: aparece e some sem mover o formulário nem reservar vão. */}
      <div className="flex flex-wrap justify-between gap-x-3 text-[0.8125rem] leading-[1.3]">
        <span id={idRotulo} className="font-semibold">
          Categoria
        </span>
        <p aria-live="polite" className="text-texto-suave">
          {nomeSugerida && (
            <>
              <span aria-hidden="true">Sugerida: {nomeSugerida}</span>
              <span className="sr-only">Categoria sugerida: {nomeSugerida}</span>
            </>
          )}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {categorias.map((c) => (
          <label
            key={c.id}
            className="inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-full border border-linha-forte py-1 pl-1 pr-3.5 font-semibold leading-tight transition-colors duration-150 motion-reduce:transition-none hover:border-acao has-[:checked]:border-acao has-[:checked]:bg-secundario-fundo has-[:checked]:text-secundario-texto has-[:checked]:shadow-[inset_0_0_0_1px_var(--acao)] has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foco"
          >
            <input
              type="radio"
              name={`${id}-categoria`}
              value={c.id}
              checked={valor === c.id}
              onChange={() => onChange(c.id)}
              // Tocar na opção já marcada (a sugerida, ou "Outros") não dispara change, mas é uma escolha.
              onClick={() => onChange(c.id)}
              className="sr-only"
            />
            <IconeCategoria categoria={c} tamanho="sm" />
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {c.nome}
              {sugerida === c.id && <span className="sr-only">, sugerida</span>}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
