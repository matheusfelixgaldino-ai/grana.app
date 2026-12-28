'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cartaoInicio, tituloSecao } from '@/components/estilos';
import { formatarDataCurta, nomeDoMes, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import { formatarBRL } from '@/lib/dinheiro';
import { diasDoMes, lancamentosDoMes, nomesDoDia, previsaoDoMes, type DiaDoMes, type Previsao } from '@/lib/folego/mes';
import type { AjusteSaldo, Lancamento, ResumoFolego } from '@/lib/folego/tipos';
import { usePainel } from '@/lib/movimento/inicio';
import { linhasDeGrade, rotuloDeValor, rotulosDosDias } from '@/lib/grafico/escala';

const comSinal = (centavos: number) => `${centavos < 0 ? '−' : ''}${formatarBRL(Math.abs(centavos))}`;
/** Para leitor de tela, que pode não anunciar o "−". */
const falado = (centavos: number) => `${centavos < 0 ? 'negativo de ' : ''}${formatarBRL(Math.abs(centavos))}`;

function textoMedia(r: ResumoFolego, temMetas: boolean): string | null {
  if (r.ritmoDiario === 0) return null;
  const media = `Média de ${formatarBRL(r.ritmoDiario)} por dia`;
  if (r.diasDeDados === 1) return `${media}, com 1 dia de dados.`;
  return `${media} nos últimos ${r.diasDeDados} dias, sem contar contas fixas${temMetas ? ' e metas' : ''}.`;
}

interface Medida {
  largura: number;
  /** Fator da fonte do usuário, que o texto e os espaços do SVG acompanham. */
  rem: number;
  /** A versão de 1024px ou mais. */
  amplo: boolean;
}

/**
 * Tamanho da área do gráfico, ou null até medir: nada é desenhado antes, para a faixa e o ponto não deslizarem ao
 * abrir a tela. A altura já está reservada no CSS, em rem.
 */
function useMedida() {
  const ref = useRef<HTMLDivElement>(null);
  // Sem ResizeObserver (jsdom), uma medida fixa.
  const [medida, setMedida] = useState<Medida | null>(() => (typeof ResizeObserver === 'undefined' ? { largura: 640, rem: 1, amplo: false } : null));
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(() => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
      setMedida({ largura: el.clientWidth, rem, amplo: el.clientHeight / rem > 320 });
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  return [ref, medida] as const;
}

/** Medidas do desenho, em px (DESIGN.md › Gráficos). A soma das alturas é a do contêiner: 350 e 302px. */
function geometria(medida: Medida, dias: DiaDoMes[], previsao: Previsao | null, ritmo: number, ultimo: number) {
  const { largura, rem: k, amplo } = medida;
  const gradeSaldo = linhasDeGrade([...dias.map((d) => d.saldo), previsao?.valor ?? 0]);
  const gradeGastos = linhasDeGrade([...dias.map((d) => d.gasto), ritmo]);
  const letras = Math.max(...[...gradeSaldo, ...gradeGastos].map((v) => rotuloDeValor(v).length));
  const esquerda = Math.max(54, letras * 7 + 8) * k;
  const passo = Math.max(1, largura - esquerda) / ultimo;
  const topoSaldo = 30 * k;
  const baseSaldo = topoSaldo + (amplo ? 160 : 130) * k;
  const topoGastos = baseSaldo + 42 * k;
  const baseGastos = topoGastos + (amplo ? 92 : 74) * k;
  const vertical = (grade: number[], topo: number, base: number) => (v: number) =>
    base - ((base - topo) * (v - grade[0])) / (grade.at(-1)! - grade[0]);
  return {
    largura, k, amplo, gradeSaldo, gradeGastos, esquerda, passo, topoSaldo, topoGastos, baseGastos,
    altura: baseGastos + 26 * k,
    /** Meio da coluna do dia. */
    x: (dia: number) => esquerda + (dia - 0.5) * passo,
    ySaldo: vertical(gradeSaldo, topoSaldo, baseSaldo),
    yGasto: vertical(gradeGastos, topoGastos, baseGastos),
  };
}
type Geometria = ReturnType<typeof geometria>;

function Grade({ linhas, y, g }: { linhas: number[]; y: (v: number) => number; g: Geometria }) {
  return linhas.map((v) => (
    <g key={v}>
      <line
        x1={g.esquerda} x2={g.largura} y1={y(v)} y2={y(v)}
        className={v === 0 && linhas[0] < 0 ? 'stroke-linha-forte' : 'stroke-linha'}
      />
      <text x={0} y={y(v) + 4 * g.k}>{rotuloDeValor(v)}</text>
    </g>
  ));
}

function PrevisaoTracejada({ previsao, dias, g }: { previsao: Previsao; dias: DiaDoMes[]; g: Geometria }) {
  const hoje = dias.at(-1)!;
  const de = { x: g.x(hoje.dia), y: g.ySaldo(hoje.saldo) };
  const ate = { x: g.esquerda + previsao.posicao * g.passo, y: g.ySaldo(previsao.valor) };
  // O rótulo fica no meio da reta, acima da linha mais alta que passar por baixo dele.
  const meio = 32 * g.k;
  const x = Math.min((de.x + ate.x) / 2, g.largura - meio);
  const naReta = Math.max(de.x, x - meio);
  const alturas = [
    de.y + ((ate.y - de.y) * (naReta - de.x)) / (ate.x - de.x),
    ...dias.filter((d) => g.x(d.dia) >= x - meio - g.passo).map((d) => g.ySaldo(d.saldo)),
  ];
  return (
    <>
      <line data-parte="previsao" data-depois x1={de.x} y1={de.y} x2={ate.x} y2={ate.y} className="stroke-acao" strokeWidth={2} strokeDasharray="4 5" />
      {g.amplo && (
        <text data-depois x={x} y={Math.max(12 * g.k, Math.min(...alturas) - 12)} textAnchor="middle" className="stroke-superficie [paint-order:stroke]" strokeWidth={4}>
          previsão
        </text>
      )}
    </>
  );
}

function Desenho({ dias, previsao, ritmo, hoje, escolhido, g }: { dias: DiaDoMes[]; previsao: Previsao | null; ritmo: number; hoje: DataISO; escolhido: DiaDoMes; g: Geometria }) {
  const { x, ySaldo, yGasto, passo, k } = g;
  const [primeiro, ultimo] = [dias[0], dias.at(-1)!];
  const linha = `M${dias.map((d) => `${x(d.dia)} ${ySaldo(d.saldo)}`).join('L')}`;
  const largo = Math.min(20 * k, passo * 0.68);
  const coluna = (d: DiaDoMes) => {
    const alto = Math.max(2, g.baseGastos - yGasto(d.gasto));
    const canto = Math.min(4, alto, largo / 2);
    return `M${x(d.dia) - largo / 2} ${g.baseGastos}v${canto - alto}q0 ${-canto} ${canto} ${-canto}h${largo - 2 * canto}q${canto} 0 ${canto} ${canto}v${alto - canto}z`;
  };
  const rotulos = rotulosDosDias({
    hoje: ultimo.dia, ultimo: Number(ultimoDiaDoMes(hoje).slice(8)), comUltimo: g.amplo, inicio: g.esquerda, fim: g.largura, largura: 32 * k,
  });
  const move = 'transition-transform duration-[160ms] ease-out motion-reduce:transition-none';

  return (
    <svg
      viewBox={`0 0 ${g.largura} ${g.altura}`}
      aria-hidden="true"
      className="absolute inset-0 size-full overflow-visible fill-texto-suave text-[0.8125rem] font-medium"
    >
      <rect
        data-parte="faixa" y={g.topoSaldo - 8} width={passo} height={g.baseGastos - g.topoSaldo + 8} rx={Math.min(8, passo / 2)}
        className={`fill-secundario-fundo ${move}`} style={{ transform: `translateX(${x(escolhido.dia) - passo / 2}px)` }}
      />
      <text x={0} y={12 * k} className="fill-texto font-semibold">Saldo</text>
      <text x={0} y={g.topoGastos - 16 * k} className="fill-texto font-semibold">Gastos</text>
      <Grade linhas={g.gradeSaldo} y={ySaldo} g={g} />
      <Grade linhas={g.gradeGastos} y={yGasto} g={g} />

      <path data-parte="area" data-depois d={`${linha}L${x(ultimo.dia)} ${ySaldo(0)}L${x(primeiro.dia)} ${ySaldo(0)}z`} className="fill-acao" opacity={0.1} />
      {previsao && <PrevisaoTracejada previsao={previsao} dias={dias} g={g} />}
      <path data-parte="saldo" pathLength={1} d={linha} fill="none" className="stroke-acao" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />

      {dias.map((d) => d.gasto > 0 && <path key={d.dia} data-coluna={d.dia} d={coluna(d)} className={`origin-bottom [transform-box:fill-box] ${d.dia === escolhido.dia ? 'fill-acao' : 'fill-serie'}`} />)}
      {ritmo > 0 && (
        <line
          data-parte="media" data-depois x1={x(primeiro.dia) - passo / 2} x2={x(ultimo.dia) + passo / 2} y1={yGasto(ritmo)} y2={yGasto(ritmo)}
          className="stroke-texto" strokeWidth={1.5}
        />
      )}
      <circle
        data-parte="ponto" data-depois r={6} strokeWidth={2.5} className={`fill-acao stroke-superficie ${move}`}
        style={{ transform: `translate(${x(escolhido.dia)}px, ${ySaldo(escolhido.saldo)}px)` }}
      />
      {rotulos.map((r) => (
        <text key={r.dia} data-rotulo={r.dia} x={r.x} y={g.altura - 4 * k} textAnchor={r.ancora} className={r.dia === ultimo.dia ? 'fill-texto font-semibold' : undefined}>
          {r.dia === ultimo.dia ? 'hoje' : formatarDataCurta(`${hoje.slice(0, 8)}${String(r.dia).padStart(2, '0')}`)}
        </text>
      ))}
    </svg>
  );
}

function Leitura({ dia, ehHoje, lancamentos }: { dia: DiaDoMes; ehHoje: boolean; lancamentos: Lancamento[] }) {
  const { nomes, mais } = nomesDoDia(lancamentos, dia.data);
  return (
    <div data-testid="leitura-do-dia" className="flex min-w-0 flex-wrap gap-x-4 gap-y-2 min-[390px]:gap-x-7 @min-[54rem]:flex-nowrap @min-[54rem]:justify-end">
      <div className="min-w-0 basis-full @min-[54rem]:basis-auto @min-[54rem]:text-right">
        <p className="text-[0.8125rem] text-texto-suave">{ehHoje ? 'Hoje' : formatarDataCurta(dia.data)}</p>
        {/* Uma linha só, para a altura não mudar de um dia para o outro. */}
        <p className="flex font-semibold whitespace-nowrap @min-[54rem]:justify-end">
          <span className="truncate">{nomes.length ? nomes.join(', ') : 'Nenhum lançamento'}</span>
          {mais > 0 && <span className="shrink-0 whitespace-pre"> e mais {mais}</span>}
        </p>
      </div>
      {([['Gastou', dia.gasto], ['Saldo', dia.saldo]] as const).map(([rotulo, valor]) => (
        <div key={rotulo} className="min-w-[6rem] shrink-0">
          <p className="text-[0.8125rem] text-texto-suave">{rotulo}</p>
          <p className="valor text-[min(1.25rem,12cqi)] leading-tight font-bold whitespace-nowrap">{comSinal(valor)}</p>
        </div>
      ))}
    </div>
  );
}

/** "Seu mês, dia a dia": saldo em cima e gastos embaixo, no mesmo eixo de dias (DESIGN.md › Gráficos). */
export function PainelMes({
  resumo,
  ajuste,
  lancamentos,
  hoje,
  temMetas,
  className = '',
}: {
  resumo: ResumoFolego;
  ajuste: AjusteSaldo;
  lancamentos: Lancamento[];
  hoje: DataISO;
  temMetas: boolean;
  className?: string;
}) {
  const doMes = lancamentosDoMes(lancamentos, hoje);
  return (
    <section aria-labelledby="seu-mes" className={`${cartaoInicio} relative flex min-w-0 flex-col gap-3 ${className}`}>
      {doMes.length === 0 ? (
        <>
          <h2 id="seu-mes" className={tituloSecao}>Seu mês, dia a dia</h2>
          <p className="max-w-[60ch] text-texto-suave">Quando você registrar o primeiro gasto do mês, ele aparece aqui, dia a dia.</p>
        </>
      ) : (
        <Graficos resumo={resumo} dias={diasDoMes({ ajuste, lancamentos, hoje, saldo: resumo.saldo })} lancamentos={doMes} hoje={hoje} temMetas={temMetas} />
      )}
    </section>
  );
}

function Graficos({ resumo, dias, lancamentos, hoje, temMetas }: { resumo: ResumoFolego; dias: DiaDoMes[]; lancamentos: Lancamento[]; hoje: DataISO; temMetas: boolean }) {
  const [area, medida] = useMedida();
  /** null = hoje, que segue o relógio e o saldo. */
  const [data, setData] = useState<DataISO | null>(null);
  const ultimoDia = dias.at(-1)!;
  const escolhido = dias.find((d) => d.data === data) ?? ultimoDia;
  const previsao = previsaoDoMes(resumo, hoje);
  const g = medida && geometria(medida, dias, previsao, resumo.ritmoDiario, Number(ultimoDiaDoMes(hoje).slice(8)));
  const media = textoMedia(resumo, temMetas);
  usePainel(area, g !== null, JSON.stringify([g?.amplo, dias]));

  /** O dia mais próximo entre os que têm dados. */
  const escolher = (dia: number) => {
    const d = dias[Math.min(dias.length - 1, Math.max(0, dia - dias[0].dia))];
    setData(d === ultimoDia ? null : d.data);
  };
  const apontar = (e: PointerEvent<HTMLDivElement>) => {
    if (g) escolher(Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - g.esquerda) / g.passo) + 1);
  };
  /** Dia de antes do toque: se o gesto virar rolagem da página (pointercancel), a escolha é desfeita. */
  const antesDoToque = useRef<DataISO | null>(null);
  const teclar = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const alvo = {
      ArrowLeft: escolhido.dia - 1, ArrowDown: escolhido.dia - 1, ArrowRight: escolhido.dia + 1, ArrowUp: escolhido.dia + 1,
      Home: dias[0].dia, End: ultimoDia.dia,
    }[e.key];
    if (alvo === undefined) return;
    e.preventDefault();
    escolher(alvo);
  };

  return (
    <>
      {/* Lado a lado só quando cabe na fonte do usuário: a largura do cartão é fixa em px, e os textos crescem em rem. */}
      <div className="@container">
        <div className="flex flex-col gap-3.5 @min-[54rem]:flex-row @min-[54rem]:items-start @min-[54rem]:justify-between @min-[54rem]:gap-8">
          <div className="flex flex-col gap-1 @min-[54rem]:max-w-[26rem] @min-[54rem]:shrink-0">
            <h2 id="seu-mes" className={tituloSecao}>Seu mês, dia a dia</h2>
            {(media || previsao) && (
              <p className="text-[0.8125rem] text-texto-suave">
                {[media, previsao && 'Tracejado: previsão do saldo, já contando o que ainda vence.'].filter(Boolean).join(' ')}
              </p>
            )}
          </div>
          <Leitura dia={escolhido} ehHoje={escolhido === ultimoDia} lancamentos={lancamentos} />
        </div>
      </div>
      <div
        ref={area}
        role="slider"
        tabIndex={0}
        aria-label="Dia do mês"
        aria-valuemin={dias[0].dia}
        aria-valuemax={ultimoDia.dia}
        aria-valuenow={escolhido.dia}
        aria-valuetext={`${escolhido.dia} de ${nomeDoMes(hoje)}: gastou ${falado(escolhido.gasto)}, saldo ${falado(escolhido.saldo)}`}
        onPointerDown={(e) => {
          antesDoToque.current = data;
          apontar(e);
        }}
        onPointerCancel={() => setData(antesDoToque.current)}
        onPointerMove={apontar}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setData(null)}
        onKeyDown={teclar}
        className="relative mt-1.5 h-[18.875rem] touch-pan-y rounded-[12px] select-none focus-visible:outline-offset-[6px] lg:h-[21.875rem]"
      >
        {g && <Desenho dias={dias} previsao={previsao} ritmo={resumo.ritmoDiario} hoje={hoje} escolhido={escolhido} g={g} />}
      </div>
      <div className="sr-only">
        <table>
          <caption>Gastos e saldo por dia</caption>
          <thead>
            <tr>
              <th scope="col">Dia</th>
              <th scope="col">Gastos</th>
              <th scope="col">Saldo</th>
            </tr>
          </thead>
          <tbody>
            {dias.map((d) => (
              <tr key={d.dia}>
                <th scope="row">{formatarDataCurta(d.data)}</th>
                <td>{falado(d.gasto)}</td>
                <td>{falado(d.saldo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
