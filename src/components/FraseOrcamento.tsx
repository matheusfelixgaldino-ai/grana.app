import { ArrowRightFromLine, ChevronsRight } from 'lucide-react';
import type { EstadoOrcamento } from '@/lib/orcamento/calculo';

/**
 * Frase do orçamento com o ícone do estado (spec da Fase 4 › Estados). "Indo rápido" é neutro; só "Passou"
 * usa coral, na frase e no ícone, nunca em selo, fundo ou barra: a cor de estado é da régua.
 */
export function FraseOrcamento({ estado, children, className = '' }: { estado: EstadoOrcamento; children: string; className?: string }) {
  const Icone = estado === 'passou' ? ArrowRightFromLine : estado === 'indo-rapido' ? ChevronsRight : null;
  const cor = estado === 'passou' ? 'font-semibold text-apertado-ink' : 'text-texto-suave';
  return (
    <span className={`flex items-start gap-1.5 ${cor} ${className}`}>
      {Icone && <Icone size={16} strokeWidth={2} aria-hidden="true" className="mt-[0.2em] shrink-0" />}
      {children}
    </span>
  );
}
