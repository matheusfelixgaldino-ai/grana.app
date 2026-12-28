/** Escalas e rótulos dos gráficos do Início (DESIGN.md › Gráficos). Valores em centavos. */

const REAL = 100;
const PASSOS = [1, 2, 2.5, 5];

/** Linhas de grade em reais inteiros e redondos, 3 ou 4, sempre com o zero, cobrindo todos os valores. */
export function linhasDeGrade(valores: number[]): number[] {
  const max = Math.max(0, ...valores);
  const min = Math.min(0, ...valores);
  let melhor: number[] | null = null;
  for (let base = REAL; ; base *= 10) {
    for (const p of PASSOS) {
      const passo = p * base;
      if (passo % REAL !== 0) continue; // sem centavos no rótulo
      const abaixo = Math.ceil(-min / passo);
      const acima = Math.max(Math.ceil(max / passo), 2 - abaixo);
      if (abaixo + acima > 3) continue;
      const linhas = Array.from({ length: abaixo + acima + 1 }, (_, i) => (i - abaixo) * passo);
      if (!melhor || linhas.at(-1)! - linhas[0] < melhor.at(-1)! - melhor[0]) melhor = linhas;
    }
    // Passos maiores só deixariam mais espaço vazio.
    if (melhor) return melhor;
  }
}

/** "R$ 600", "−R$ 200" e, a partir de R$ 10.000, "R$ 12 mil". */
export function rotuloDeValor(centavos: number): string {
  const reais = Math.abs(centavos) / REAL;
  const texto = reais >= 10_000 ? `${(reais / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : reais.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  return `${centavos < 0 ? '−' : ''}R$\u00a0${texto}`;
}

export interface RotuloDeDia {
  dia: number;
  x: number;
  ancora: 'start' | 'middle' | 'end';
}

/**
 * Dias escritos no eixo: 1, 10, 20, hoje e, com `comUltimo`, o último. O de hoje sempre fica; o que encostar
 * nele, ou em outro já escrito, some.
 */
export function rotulosDosDias(e: {
  hoje: number;
  ultimo: number;
  comUltimo: boolean;
  /** Começo e fim do eixo, em px. */
  inicio: number;
  fim: number;
  /** Largura aproximada de um rótulo, em px. */
  largura: number;
}): RotuloDeDia[] {
  const passo = (e.fim - e.inicio) / e.ultimo;
  const centro = (dia: number) => e.inicio + (dia - 0.5) * passo;
  const meio = e.largura / 2;
  const hoje: RotuloDeDia = { dia: e.hoje, x: Math.min(e.fim - meio, Math.max(e.inicio + meio, centro(e.hoje))), ancora: 'middle' };
  const outros: RotuloDeDia[] = [
    { dia: 1, x: centro(1), ancora: 'start' },
    ...(e.comUltimo ? [{ dia: e.ultimo, x: e.fim, ancora: 'end' as const }] : []),
    { dia: 10, x: centro(10), ancora: 'middle' },
    { dia: 20, x: centro(20), ancora: 'middle' },
  ];
  const esquerda = (r: RotuloDeDia) => r.x - { start: 0, middle: meio, end: e.largura }[r.ancora];
  const aceitos = [hoje];
  for (const r of outros) if (aceitos.every((a) => Math.abs(esquerda(a) - esquerda(r)) >= e.largura + 4)) aceitos.push(r);
  return aceitos.sort((a, b) => a.dia - b.dia);
}
