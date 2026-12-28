import type { ReactNode } from 'react';
import { Trash2 } from 'lucide-react';

/** Lado direito de uma linha (histórico e contas fixas): o valor e o botão de remover, que com fonte muito grande descem juntos. */
export function ValorComRemover({ nome, onRemover, className = '', children }: { nome: string; onRemover(): void; className?: string; children: ReactNode }) {
  return (
    // O ícone, e não a área de toque, alinha com a borda do conteúdo do cartão.
    <div className="-mr-[15px] ml-auto flex flex-wrap items-center justify-end">
      <span className={`valor font-semibold whitespace-nowrap ${className}`}>{children}</span>
      <button
        type="button"
        aria-label={`Remover ${nome}`}
        onClick={onRemover}
        className="flex size-[48px] shrink-0 items-center justify-center rounded-full text-texto-suave -outline-offset-3 transition-colors duration-150 hover:text-texto"
      >
        <Trash2 size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
