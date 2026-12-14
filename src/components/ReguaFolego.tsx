import { Calendar } from 'lucide-react';
import { formatarDataCurta, type DataISO } from '@/lib/datas';
import type { Estado, ResumoFolego } from '@/lib/folego/tipos';

const ROTULO: Record<Estado, string> = { folgado: 'Folgado', 'no-limite': 'No limite', apertado: 'Apertado' };
const FILL: Record<Estado, string> = {
  folgado: 'bg-folgado-fill',
  'no-limite': 'bg-limite-fill',
  apertado: 'bg-apertado-fill',
};

const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const faltam = (n: number) => `${n === 1 ? 'falta' : 'faltam'} ${dias(n)}`;

function legenda(r: ResumoFolego, estado: Estado): string {
  if (estado === 'folgado') return `+${dias(r.diasSobra)} de sobra`;
  if (r.diasFaltando > 0) return faltam(r.diasFaltando);
  if (r.diasSobra > 0) return `${r.diasSobra === 1 ? 'sobra' : 'sobram'} ${dias(r.diasSobra)}`;
  return 'chega no fim do mês, sem sobra';
}

function textoMeter(r: ResumoFolego, estado: Estado, cobertos: number): string {
  const total = r.diasRestantes;
  if (r.diasFaltando > 0) {
    return `Seu dinheiro cobre ${cobertos} de ${total} dias. ${ROTULO[estado]}: ${faltam(r.diasFaltando)}.`;
  }
  if (r.diasSobra > 0) return `Seu dinheiro cobre os ${total} dias e sobram ${r.diasSobra}. ${ROTULO[estado]}.`;
  return `Seu dinheiro cobre os ${total} dias. ${ROTULO[estado]}.`;
}

/** Linha do tempo de hoje até o fim do mês (DESIGN.md › Régua de fôlego). */
export function ReguaFolego({ resumo: r, fimDoMes }: { resumo: ResumoFolego; fimDoMes: DataISO }) {
  if (r.estado === null || r.cobertura === null || r.diasCobertos === null) {
    return <p className="text-texto-suave">Registre seus gastos por alguns dias para ver seu fôlego.</p>;
  }
  const estado = r.estado;
  const cobertos = Math.min(Math.floor(r.diasCobertos), r.diasRestantes);
  const pct = `${Math.min(r.cobertura, 1) * 100}%`;
  const corLegenda = estado === 'apertado' ? 'text-apertado-ink' : 'text-texto-suave';

  return (
    <div className="w-full">
      <div
        role="meter"
        aria-label="Régua de fôlego"
        aria-valuemin={0}
        aria-valuemax={r.diasRestantes}
        aria-valuenow={cobertos}
        aria-valuetext={textoMeter(r, estado, cobertos)}
        className="relative h-4 rounded-full bg-linha"
      >
        <div
          className={`regua-fill absolute inset-y-0 left-0 rounded-full ${FILL[estado]}`}
          style={{ width: pct }}
        />
        {estado === 'apertado' && (
          <div
            data-testid="regua-descoberto"
            className="regua-descoberto absolute inset-y-0 right-0 rounded-r-full"
            style={{ left: pct }}
          />
        )}
        <div className="absolute -right-px -top-1 h-6 w-0.5 rounded-sm bg-linha-forte" />
      </div>
      <div
        aria-hidden="true"
        className="mt-2.5 flex items-center justify-between gap-3 text-[0.8125rem] font-semibold leading-[1.3] text-texto-suave"
      >
        <span>hoje</span>
        <span className={corLegenda}>{legenda(r, estado)}</span>
        <span className="inline-flex items-center gap-1">
          <Calendar size={14} strokeWidth={2} aria-hidden="true" />
          {formatarDataCurta(fimDoMes)}
        </span>
      </div>
    </div>
  );
}
