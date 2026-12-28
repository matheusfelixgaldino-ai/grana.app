import type { ReactNode } from 'react';
import { cartaoLancamentos, tituloSecao } from '@/components/estilos';

/** Uma seção de Ajustes: um cartão só, com título, texto de apoio, lista e, no fim, o botão da seção (DESIGN.md › Cards). */
export function CartaoSecao({ id, titulo, apoio, children }: { id: string; titulo: string; apoio?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`${cartaoLancamentos} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        {/* O Início leva a #secao-contas: a margem deixa o começo do cartão à vista. */}
        <h2 id={id} className={`${tituloSecao} scroll-mt-10`}>
          {titulo}
        </h2>
        {apoio && <p className="max-w-[60ch] text-texto-suave">{apoio}</p>}
      </div>
      {children}
    </section>
  );
}
