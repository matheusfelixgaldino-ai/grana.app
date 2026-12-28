import { ICONES, type Categoria } from '@/lib/categorias/catalogo';
import { classesTom } from '@/lib/categorias/tons';

const TAMANHOS = {
  /** Listas: quadrado com cantos de 14px. */
  md: { caixa: 'size-10 rounded-[14px]', icone: 20 },
  /** Lugares apertados: círculo. */
  sm: { caixa: 'size-8 rounded-full', icone: 16 },
} as const;

/**
 * Ícone da categoria sobre o fundo do tom. Decorativo: quem usa sempre escreve o nome ao lado
 * (categoria nunca é identificada só pela cor nem só pelo ícone).
 */
export function IconeCategoria({ categoria, tamanho = 'md' }: { categoria: Categoria; tamanho?: keyof typeof TAMANHOS }) {
  const { Icone } = ICONES[categoria.icone] ?? ICONES.etiqueta;
  const t = TAMANHOS[tamanho];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center ${t.caixa} ${classesTom(categoria.cor)}`}
    >
      <Icone size={t.icone} strokeWidth={2} aria-hidden="true" />
    </span>
  );
}
