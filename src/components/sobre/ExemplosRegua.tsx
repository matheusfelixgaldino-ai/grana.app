'use client';

import { ReguaFolego } from '@/components/ReguaFolego';
import { SeloEstado } from '@/components/SeloEstado';
import { ultimoDiaDoMes } from '@/lib/datas';
import { resumoExemplo } from '@/lib/landing/simulacao';
import type { Estado } from '@/lib/folego/tipos';
import { useHojeCliente } from './useHojeCliente';

const EXEMPLOS: { estado: Estado; frase: string }[] = [
  { estado: 'folgado', frase: 'No ritmo atual, sobram 6 dias no fim do mês.' },
  { estado: 'no-limite', frase: 'No ritmo atual, o dinheiro chega certinho ao fim do mês.' },
  { estado: 'apertado', frase: 'No ritmo atual, o dinheiro acaba 4 dias antes do fim do mês.' },
];

/** Os três estados da régua, com os componentes do app e o fim do mês de hoje. */
export function ExemplosRegua() {
  const hoje = useHojeCliente();
  return (
    <ul className="flex flex-col gap-10">
      {EXEMPLOS.map(({ estado, frase }) => (
        <li key={estado} className="grid gap-4 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:items-center lg:gap-12">
          {/* Antes de saber o dia, o trilho vazio guarda o lugar e a página não pula. */}
          <div className="min-h-[3.25rem]">
            {hoje ? <ReguaFolego resumo={resumoExemplo(estado)} fimDoMes={ultimoDiaDoMes(hoje)} /> : <div aria-hidden="true" className="h-4 rounded-full bg-linha" />}
          </div>
          <p className="flex flex-col items-start gap-2">
            <SeloEstado estado={estado} />
            <span>{frase}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
