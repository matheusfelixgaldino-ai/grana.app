import type { Lancamento } from '@/lib/folego/tipos';

type Tipo = Lancamento['tipo'];

/** Gasto ou Entrada num controle só: a marca desliza de um lado para o outro. Grupo de rádio nativo (as setas trocam). */
export function SeletorTipo({ valor, onChange }: { valor: Tipo; onChange(tipo: Tipo): void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Tipo</legend>
      <div className="relative grid grid-cols-2 rounded-full bg-fundo p-1">
        <span
          aria-hidden="true"
          data-parte="marca"
          className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full border border-acao bg-secundario-fundo transition-transform duration-200 ease-(--curva) motion-reduce:transition-none ${
            valor === 'entrada' ? 'translate-x-full' : ''
          }`}
        />
        {(['gasto', 'entrada'] as const).map((t) => (
          <label
            key={t}
            className="relative flex min-h-12 cursor-pointer items-center justify-center rounded-full px-2 py-1 text-center leading-tight font-semibold text-texto-suave has-[:checked]:text-secundario-texto has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foco"
          >
            <input type="radio" name="tipo" value={t} checked={valor === t} onChange={() => onChange(t)} className="sr-only" />
            {t === 'gasto' ? 'Gasto' : 'Entrada'}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
