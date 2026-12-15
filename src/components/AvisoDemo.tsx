'use client';

import Link from 'next/link';
import { FlaskConical } from 'lucide-react';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';

/** Faixa no topo enquanto o app mostra os dados de exemplo. Sair apaga o demo e volta à primeira tela. */
export function AvisoDemo() {
  const hidratado = useHidratado();
  const demo = useGrana((s) => s.demo);
  const apagarTudo = useGrana((s) => s.apagarTudo);
  if (!hidratado || !demo) return null;

  return (
    <aside aria-label="Modo demonstração" className="bg-secundario-fundo text-secundario-texto">
      {/* Mesmas larguras e margens de gradeTela: o aviso alinha com o título da tela em qualquer largura. */}
      <div className="mx-auto flex max-w-[480px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-1 text-sm md:max-w-[560px] md:px-8 lg:max-w-[56rem] lg:px-12 xl:max-w-[68rem]">
        <p className="flex items-center gap-2 font-semibold">
          <FlaskConical size={16} aria-hidden="true" />
          Você está vendo dados de exemplo
        </p>
        <Link href="/" onClick={apagarTudo} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Começar com meus dados
        </Link>
      </div>
    </aside>
  );
}
