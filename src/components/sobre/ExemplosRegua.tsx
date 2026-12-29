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
    // A partir de 1024px, três colunas com as linhas alinhadas entre si (subgrid): uma legenda que quebra não desalinha.
    <ul className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:grid-rows-[auto_auto_auto] lg:gap-x-10 lg:gap-y-4">
      {EXEMPLOS.map(({ estado, frase }) => (
        <li key={estado} className="flex flex-col items-start gap-4 lg:row-span-3 lg:grid lg:grid-rows-subgrid lg:justify-items-start">
          <SeloEstado estado={estado} />
          <ReguaFolego resumo={resumoExemplo(estado)} fimDoMes={FIM_EXEMPLO} />
          <p>{frase}</p>
        </li>
      ))}
    </ul>
  );
}

export const LEGENDA_EXEMPLOS = `Exemplos num dia 12 de dezembro: ${DIAS_EXEMPLO} dias até 31/12, contando hoje.`;
