import { ReguaFolego } from '@/components/ReguaFolego';
import { SeloEstado } from '@/components/SeloEstado';
import { DIAS_EXEMPLO, FIM_EXEMPLO, resumoExemplo } from '@/lib/landing/simulacao';
import type { Estado } from '@/lib/folego/tipos';

const EXEMPLOS: { estado: Estado; frase: string }[] = [
  { estado: 'folgado', frase: 'No ritmo atual, sobram 6 dias no fim do mês.' },
  { estado: 'no-limite', frase: 'No ritmo atual, o dinheiro chega certinho ao fim do mês.' },
  { estado: 'apertado', frase: 'No ritmo atual, o dinheiro acaba 4 dias antes do fim do mês.' },
];

/**
 * Os três estados da régua, com os componentes do app, num mês de exemplo fixo (hoje = 12/12,
 * fim = 31/12, 20 dias contando hoje). Estático: não depende do dia de quem lê.
 */
export function ExemplosRegua() {
  return (
    <ul className="flex flex-col gap-10">
      {EXEMPLOS.map(({ estado, frase }) => (
        <li key={estado} className="grid gap-4 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:items-center lg:gap-12">
          <ReguaFolego resumo={resumoExemplo(estado)} fimDoMes={FIM_EXEMPLO} />
          <div className="flex flex-col items-start gap-2">
            <SeloEstado estado={estado} />
            <p>{frase}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export const LEGENDA_EXEMPLOS = `Exemplos num dia 12 de dezembro: ${DIAS_EXEMPLO} dias até 31/12, contando hoje.`;
