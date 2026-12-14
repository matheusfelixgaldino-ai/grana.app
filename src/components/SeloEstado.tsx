import { Gauge, TriangleAlert, Wind, type LucideIcon } from 'lucide-react';
import type { Estado } from '@/lib/folego/tipos';

const SELOS: Record<Estado, { rotulo: string; Icone: LucideIcon; classes: string }> = {
  folgado: { rotulo: 'Folgado', Icone: Wind, classes: 'bg-folgado-tint text-folgado-ink' },
  'no-limite': { rotulo: 'No limite', Icone: Gauge, classes: 'bg-limite-tint text-limite-ink' },
  apertado: { rotulo: 'Apertado', Icone: TriangleAlert, classes: 'bg-apertado-tint text-apertado-ink' },
};

/** Estado do fôlego: sempre ícone + rótulo + cor (DESIGN.md › Selo de estado). */
export function SeloEstado({ estado }: { estado: Estado }) {
  const { rotulo, Icone, classes } = SELOS[estado];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full py-1.5 pl-2 pr-3 text-[0.8125rem] font-semibold leading-[1.3] tracking-[0.01em] ${classes}`}
    >
      <Icone size={16} strokeWidth={2} aria-hidden="true" />
      {rotulo}
    </span>
  );
}
