'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, ReceiptText, SlidersHorizontal, type LucideIcon } from 'lucide-react';

const DESTINOS: { href: string; rotulo: string; Icone: LucideIcon }[] = [
  { href: '/', rotulo: 'Início', Icone: House },
  { href: '/lancamentos', rotulo: 'Lançamentos', Icone: ReceiptText },
  { href: '/ajustes', rotulo: 'Ajustes', Icone: SlidersHorizontal },
];

/**
 * Navegação principal (DESIGN.md › Navigation). Um só elemento que muda de forma por CSS:
 * barra inferior abaixo de 1024px, trilho de 6rem (96px) de 1024 a 1439px e lateral de 15,5rem (248px) com a marca a partir de 1440px.
 */
export function NavBar() {
  const atual = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-linha bg-superficie pb-[env(safe-area-inset-bottom)] lg:top-0 lg:right-auto lg:w-[6rem] lg:border-t-0 lg:border-r lg:pb-0 xl:w-[15.5rem] xl:px-4"
    >
      <p className="hidden px-3 pt-8 pb-6 font-display text-[1.25rem] leading-none font-bold tracking-[-0.02em] text-secundario-texto xl:block">
        grana
      </p>
      <ul className="mx-auto flex min-h-[4.25rem] max-w-[480px] items-stretch justify-around lg:mx-0 lg:max-w-none lg:flex-col lg:justify-start lg:gap-2 lg:pt-6 xl:gap-1 xl:pt-0">
        {DESTINOS.map(({ href, rotulo, Icone }) => {
          const ativo = atual === href;
          // Anel de foco por dentro: o link encosta na borda da janela, e o anel externo saía cortado.
          return (
            <li key={href} className="flex flex-1 lg:flex-none">
              <Link
                href={href}
                aria-current={ativo ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[0.8125rem] leading-tight font-semibold -outline-offset-3 lg:min-h-[4.5rem] xl:min-h-12 xl:flex-row xl:justify-start xl:gap-3 xl:rounded-full xl:px-3 xl:py-0 xl:text-base ${
                  ativo ? 'text-secundario-texto xl:bg-secundario-fundo' : 'text-texto-suave'
                }`}
              >
                <span
                  className={`flex h-7 w-14 items-center justify-center rounded-full xl:h-auto xl:w-auto ${
                    ativo ? 'bg-secundario-fundo xl:bg-transparent' : ''
                  }`}
                >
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
