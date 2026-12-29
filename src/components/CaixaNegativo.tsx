'use client';

/**
 * "Estou no negativo", junto do campo de saldo: o teclado decimal do iPhone não tem o sinal de menos.
 * Soma-se ao sinal digitado, sem anulá-lo (parseSaldoBRL). `noBloco`: sobre o cartão roxo, no primeiro saldo.
 */
export function CaixaNegativo({ id, marcada, onChange, noBloco = false }: { id: string; marcada: boolean; onChange(marcada: boolean): void; noBloco?: boolean }) {
  return (
    <label htmlFor={id} className={`flex min-h-12 cursor-pointer items-center gap-3 self-start pr-2 font-semibold ${noBloco ? 'text-bloco-texto' : ''}`}>
      <input
        id={id}
        type="checkbox"
        checked={marcada}
        onChange={(e) => onChange(e.target.checked)}
        className={`size-5 shrink-0 ${noBloco ? 'accent-[var(--bloco-numero)]' : 'accent-[var(--acao)]'}`}
      />
      Estou no negativo
    </label>
  );
}
