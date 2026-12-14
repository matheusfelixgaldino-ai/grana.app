'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, ReceiptText, SlidersHorizontal, type LucideIcon } from 'lucide-react';

const DESTINOS: { href: string; rotulo: string; Icone: LucideIcon }[] = [
  { href: '/', rotulo: 'Início', Icone: House },
  { href: '/lancamentos', rotulo: 'Lançamentos', Icone: ReceiptText },
  { href: '/ajustes', rotulo: 'Ajustes', Icone: SlidersHorizontal },
];

/** Navegação inferior fixa (DESIGN.md › Navigation). */
export function NavBar() {
  const atual = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-linha bg-superficie pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex min-h-[4.25rem] max-w-[480px] items-stretch justify-around">
        {DESTINOS.map(({ href, rotulo, Icone }) => {
          const ativo = atual === href;
          return (
            <li key={href} className="flex flex-1">
              <Link
                href={href}
                aria-current={ativo ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[0.8125rem] leading-tight font-semibold ${
                  ativo ? 'text-secundario-texto' : 'text-texto-suave'
                }`}
              >
                <span className={`flex h-7 w-14 items-center justify-center rounded-full ${ativo ? 'bg-secundario-fundo' : ''}`}>
                  <Icone size={22} aria-hidden="true" />
                </span>
                {rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
