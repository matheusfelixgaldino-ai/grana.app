'use client';

import { useRef } from 'react';
import { Calendar } from 'lucide-react';
import { formatarDataCurta, type DataISO } from '@/lib/datas';
import type { Estado, ResumoFolego } from '@/lib/folego/tipos';
import { useRegua } from '@/lib/movimento/inicio';

const ROTULO: Record<Estado, string> = { folgado: 'Folgado', 'no-limite': 'No limite', apertado: 'Apertado' };
const FILL: Record<Estado, string> = {
  folgado: 'bg-folgado-fill',
  'no-limite': 'bg-limite-fill',
  apertado: 'bg-apertado-fill',
};

const FILL_BLOCO: Record<Estado, string> = {
  folgado: 'bg-bloco-folgado',
  'no-limite': 'bg-bloco-limite',
  apertado: 'bg-bloco-apertado',
};

/** Divisórias da régua do cartão principal, em % da largura: uma por dia ou, com mais de 15 dias, uma por semana. */
export function divisorias(diasRestantes: number): number[] {
  const passo = diasRestantes > 15 ? 7 : 1;
  return Array.from({ length: Math.ceil(diasRestantes / passo) - 1 }, (_, i) => ((i + 1) * passo * 100) / diasRestantes);
}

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

/** O preenchimento no cartão principal: cresce na entrada e vai do tamanho anterior ao novo (DESIGN.md › Movimento). */
function PreenchimentoNoBloco({ estado, parte }: { estado: Estado; parte: number }) {
  const barra = useRef<HTMLDivElement>(null);
  useRegua(barra, parte);
  return <div ref={barra} data-parte="preenchimento" className={`absolute inset-y-0 left-0 rounded-full ${FILL_BLOCO[estado]}`} style={{ width: `${parte * 100}%` }} />;
}

/** Linha do tempo de hoje até o fim do mês (DESIGN.md › Régua de fôlego). `noBloco`: a versão do cartão principal do Início. */
export function ReguaFolego({ resumo: r, fimDoMes, noBloco = false }: { resumo: ResumoFolego; fimDoMes: DataISO; noBloco?: boolean }) {
  const suave = noBloco ? 'text-bloco-texto-suave' : 'text-texto-suave';
  if (r.estado === null || r.cobertura === null || r.diasCobertos === null) {
    return <p className={suave}>Registre seus gastos por alguns dias para ver seu fôlego.</p>;
  }
  const estado = r.estado;
  const cobertos = Math.min(Math.floor(r.diasCobertos), r.diasRestantes);
  const parte = Math.min(r.cobertura, 1);
  const pct = `${parte * 100}%`;
  const corLegenda = estado !== 'apertado' ? suave : noBloco ? 'text-bloco-apertado' : 'text-apertado-ink';

  return (
    <div className="w-full">
      <div
        role="meter"
        aria-label="Régua de fôlego"
        aria-valuemin={0}
        aria-valuemax={r.diasRestantes}
        aria-valuenow={cobertos}
        aria-valuetext={textoMeter(r, estado, cobertos)}
        className={`relative rounded-full ${noBloco ? 'h-[18px] bg-bloco-trilho' : 'h-4 bg-linha'}`}
      >
        {noBloco ? (
          <PreenchimentoNoBloco estado={estado} parte={parte} />
        ) : (
          <div className={`absolute inset-y-0 left-0 rounded-full ${FILL[estado]}`} style={{ width: pct }} />
        )}
        {estado === 'apertado' && (
          <div
            data-testid="regua-descoberto"
            className={`absolute inset-y-0 right-0 rounded-r-full ${noBloco ? 'regua-descoberto-bloco' : 'regua-descoberto'}`}
            style={{ left: pct }}
          />
        )}
        {noBloco &&
          divisorias(r.diasRestantes).map((x) => (
            <div key={x} data-parte="divisoria" className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-bloco" style={{ left: `${x}%` }} />
          ))}
        <div className={`absolute -right-px -top-1 w-0.5 rounded-sm ${noBloco ? 'h-[26px] bg-bloco-texto-suave' : 'h-6 bg-linha-forte'}`} />
      </div>
      <div
        aria-hidden="true"
        className={`mt-2.5 flex items-center justify-between gap-3 text-[0.8125rem] font-semibold leading-[1.3] ${noBloco ? '' : 'flex-wrap gap-y-1'} ${suave}`}
      >
        <span>hoje</span>
        {/* Em /sobre, com fonte muito grande no celular, as três partes não cabem lado a lado e descem. */}
        <span className={`${corLegenda} ${noBloco ? '' : 'grow basis-28 text-center'}`}>{legenda(r, estado)}</span>
        <span className="inline-flex items-center gap-1">
          <Calendar size={14} strokeWidth={2} aria-hidden="true" />
          {formatarDataCurta(fimDoMes)}
        </span>
      </div>
    </div>
  );
}
