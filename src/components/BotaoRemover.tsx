import { Trash2 } from 'lucide-react';

/** Remover uma linha do histórico: só o ícone, com 48px de toque. O ícone, e não a área de toque, alinha com a borda do conteúdo. */
export function BotaoRemover({ nome, onRemover }: { nome: string; onRemover(): void }) {
  return (
    <button
      type="button"
      aria-label={`Remover ${nome}`}
      onClick={onRemover}
      className="-mr-[15px] flex size-[48px] shrink-0 items-center justify-center rounded-full text-texto-suave -outline-offset-3 transition-colors duration-150 hover:text-texto"
    >
      <Trash2 size={18} aria-hidden="true" />
    </button>
  );
}
