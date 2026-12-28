'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, ReceiptText, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { BotaoTema } from '@/components/BotaoTema';
import { larguraInicio } from '@/components/estilos';

const DESTINOS: { href: string; rotulo: string; Icone: LucideIcon }[] = [
  { href: '/', rotulo: 'Início', Icone: House },
  { href: '/lancamentos', rotulo: 'Lançamentos', Icone: ReceiptText },
  { href: '/ajustes', rotulo: 'Ajustes', Icone: SlidersHorizontal },
];

/**
 * Navegação principal (DESIGN.md › Navigation). Uma só pílula que muda de lugar por CSS: flutua embaixo da tela
 * abaixo de 1024px e, a partir daí, fica no cabeçalho, centralizada. A marca e o tema ficam no topo em todas as
 * larguras: linha de 44px no celular, as pontas do cabeçalho no computador.
 */
export function NavBar() {
  const atual = usePathname();
  return (
    <header className={`${larguraInicio} flex items-center justify-between pt-1.5 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:pt-5`}>
      <p className="justify-self-start font-display text-[1.375rem] leading-none font-[750] text-acao">grana</p>
      <nav
        aria-label="Principal"
        className="fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom))] z-10 mx-auto max-w-[560px] rounded-[26px] bg-superficie p-[5px] shadow-[0_8px_32px_rgba(42,17,89,0.18)] dark:border dark:border-linha dark:shadow-none lg:static lg:mx-0 lg:max-w-none lg:rounded-full lg:shadow-none lg:dark:border-0"
      >
        <ul className="flex gap-1">
          {DESTINOS.map(({ href, rotulo, Icone }) => {
            const ativo = atual === href;
            // O rótulo para de crescer em 6vw: com fonte a 200% num celular, os três ainda cabem na pílula.
            // Anel de foco por dentro: por fora, ele passaria por cima do item vizinho e da borda da pílula.
            return (
              <li key={href} className="flex flex-1 lg:flex-none">
                <Link
                  href={href}
                  aria-current={ativo ? 'page' : undefined}
                  className={`flex min-h-[3.375rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-[21px] text-[min(0.8125rem,6vw)] leading-tight font-semibold -outline-offset-3 lg:min-h-11 lg:flex-row lg:gap-2 lg:rounded-full lg:px-[1.125rem] lg:text-base ${
                    ativo ? 'bg-secundario-fundo text-acao' : 'text-texto-suave'
                  }`}
                >
                  <Icone size={18} aria-hidden="true" />
                  {rotulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <BotaoTema />
    </header>
  );
}
