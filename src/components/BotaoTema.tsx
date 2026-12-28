'use client';

import { Moon, Sun, type LucideIcon } from 'lucide-react';
import { ScriptAntesDaPintura } from '@/components/ScriptAntesDaPintura';
import { SCRIPT_BOTOES, type Tema } from '@/lib/tema/config';
import { escolherTema, useTemaEmUso } from '@/lib/tema/useTema';

/** A cor segue o tema por CSS (`dark:`), não por `aria-pressed`: o marcado já aparece certo na primeira pintura. */
const OPCOES: { tema: Tema; nome: string; Icone: LucideIcon; cor: string }[] = [
  { tema: 'claro', nome: 'Tema claro', Icone: Sun, cor: 'bg-secundario-fundo text-acao dark:bg-transparent dark:text-texto-suave' },
  { tema: 'escuro', nome: 'Tema escuro', Icone: Moon, cor: 'text-texto-suave dark:bg-secundario-fundo dark:text-acao' },
];

/** Sol e lua no cabeçalho (DESIGN.md › Navigation). Abaixo de 1024px, sem o fundo da pílula: a linha tem só 44px. */
export function BotaoTema() {
  const emUso = useTemaEmUso();
  return (
    <div role="group" aria-label="Tema" className="flex shrink-0 gap-1 rounded-full lg:justify-self-end lg:bg-superficie lg:p-[5px]">
      {OPCOES.map(({ tema, nome, Icone, cor }) => (
        <button
          key={tema}
          type="button"
          data-botao-tema={tema}
          aria-label={nome}
          aria-pressed={emUso === tema}
          suppressHydrationWarning
          onClick={(e) => escolherTema(tema, e.currentTarget)}
          className={`flex size-[44px] items-center justify-center rounded-full -outline-offset-3 ${cor}`}
        >
          <Icone size={18} aria-hidden="true" />
        </button>
      ))}
      <ScriptAntesDaPintura codigo={SCRIPT_BOTOES} />
    </div>
  );
}
