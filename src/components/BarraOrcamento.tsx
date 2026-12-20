import { formatarDataCurta, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import type { ResumoOrcamento } from '@/lib/orcamento/calculo';
import { textoMedidor } from '@/lib/orcamento/textos';

const pct = (parte: number) => `${Number((Math.min(Math.max(parte, 0), 1) * 100).toFixed(2))}%`;

/**
 * Medidor com marca de referência (DESIGN.md › Orçamento): quanto do orçamento foi, contra quanto do mês passou.
 * Sempre neutro (trilho `linha`, preenchimento `texto-suave`): a cor de estado é só da régua de fôlego.
 * O traço de hoje leva um contorno na cor do cartão, porque sobre o preenchimento o contraste cairia para 2,57.
 */
export function BarraOrcamento({ resumo: r, rotulo, hoje }: { resumo: ResumoOrcamento; rotulo: string; hoje: DataISO }) {
  const fim = ultimoDiaDoMes(hoje);
  const marca = pct(r.parteDoMes);
  return (
    <div className="w-full">
      <div aria-hidden="true" className="relative mb-1.5 h-[1.3em] text-[0.8125rem] font-semibold leading-[1.3] text-texto-suave">
        <span className="absolute -translate-x-1/2" style={{ left: `clamp(1.25em, ${marca}, calc(100% - 1.25em))` }}>
          hoje
        </span>
      </div>
      <div
        role="meter"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={r.orcamento}
        aria-valuenow={Math.min(r.gasto, r.orcamento)}
        aria-valuetext={textoMedidor(r)}
        className="relative h-1.5 rounded-[2px] bg-linha"
      >
        <div data-parte="usada" className="h-full rounded-[2px] bg-texto-suave" style={{ width: pct(r.parteUsada) }} />
        <div
          data-parte="hoje"
          className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-[1px] bg-texto ring-2 ring-superficie"
          style={{ left: marca }}
        />
      </div>
      <div aria-hidden="true" className="mt-1.5 flex justify-between text-[0.8125rem] leading-[1.3] text-texto-suave">
        <span>{formatarDataCurta(`${fim.slice(0, 8)}01`)}</span>
        <span>{formatarDataCurta(fim)}</span>
      </div>
    </div>
  );
}
