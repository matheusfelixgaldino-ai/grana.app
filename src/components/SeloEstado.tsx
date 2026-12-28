import { Gauge, TriangleAlert, Wind, type LucideIcon } from 'lucide-react';
import type { Estado } from '@/lib/folego/tipos';

const SELOS: Record<Estado, { rotulo: string; Icone: LucideIcon; classes: string; bloco: string }> = {
  folgado: { rotulo: 'Folgado', Icone: Wind, classes: 'bg-folgado-tint text-folgado-ink', bloco: 'text-bloco-folgado' },
  'no-limite': { rotulo: 'No limite', Icone: Gauge, classes: 'bg-limite-tint text-limite-ink', bloco: 'text-bloco-limite' },
  apertado: { rotulo: 'Apertado', Icone: TriangleAlert, classes: 'bg-apertado-tint text-apertado-ink', bloco: 'text-bloco-apertado' },
};

/**
 * Estado do fôlego: sempre ícone + rótulo + cor (DESIGN.md › Selo de estado).
 * No cartão principal (`noBloco`), sem a pílula de fundo.
 */
export function SeloEstado({ estado, noBloco = false }: { estado: Estado; noBloco?: boolean }) {
  const { rotulo, Icone, classes, bloco } = SELOS[estado];
  if (noBloco) {
    return (
      <span className={`inline-flex items-center gap-[7px] font-[650] ${bloco}`}>
        <Icone size={20} strokeWidth={2} aria-hidden="true" />
        {rotulo}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full py-1.5 pl-2 pr-3 text-[0.8125rem] font-semibold leading-[1.3] tracking-[0.01em] ${classes}`}
    >
      <Icone size={16} strokeWidth={2} aria-hidden="true" />
      {rotulo}
    </span>
  );
}
