import { describe, expect, it } from 'vitest';
import { linhasDeGrade, rotuloDeValor, rotulosDosDias } from '@/lib/grafico/escala';

describe('linhasDeGrade', () => {
  it.each([
    ['saldo do exemplo', [54355, 12000], [0, 20000, 40000, 60000]],
    ['R$ 12.345,67', [1234567], [0, 500000, 1000000, 1500000]],
    ['negativo pequeno', [-3000, 40000], [-20000, 0, 20000, 40000]],
    ['só negativo', [-45000, -10000], [-50000, -25000, 0]],
    ['tudo zero', [0, 0], [0, 100, 200]],
    ['centavos', [35], [0, 100, 200]],
  ])('%s', (_nome, valores, linhas) => expect(linhasDeGrade(valores)).toEqual(linhas));

  it('sempre 3 ou 4 linhas, em reais inteiros, com o zero e cobrindo tudo', () => {
    for (let i = 0; i < 400; i++) {
      const max = Math.round(1.05 ** i * 7);
      if (max > 1e10) break;
      for (const min of [0, -1, -Math.round(max / 7), -max, -max * 3]) {
        const g = linhasDeGrade([min, max]);
        expect([3, 4]).toContain(g.length);
        expect(g).toContain(0);
        expect(g[0]).toBeLessThanOrEqual(min);
        expect(g.at(-1)).toBeGreaterThanOrEqual(max);
        expect(g.every((v) => v % 100 === 0)).toBe(true);
      }
    }
  });
});

it.each([
  [0, 'R$ 0'],
  [60000, 'R$ 600'],
  [500000, 'R$ 5.000'],
  [999900, 'R$ 9.999'],
  [1000000, 'R$ 10 mil'],
  [1200000, 'R$ 12 mil'],
  [1250000, 'R$ 12,5 mil'],
  [-20000, '−R$ 200'],
])('rotuloDeValor(%i)', (v, texto) => expect(rotuloDeValor(v).replace(/\u00a0/g, ' ')).toBe(texto));

describe('rotulosDosDias', () => {
  const dias = (hoje: number, ultimo = 31, comUltimo = true, fim = 900) =>
    rotulosDosDias({ hoje, ultimo, comUltimo, inicio: 54, fim, largura: 36 }).map((r) => r.dia);

  it('1, 10, 20, hoje e o último', () => expect(dias(15)).toEqual([1, 10, 15, 20, 31]));
  it('sem o último no celular', () => expect(dias(15, 31, false, 326)).toEqual([1, 10, 15, 20]));
  it('hoje encosta em outro: o outro some', () => {
    expect(dias(11, 31, false, 326)).toEqual([1, 11, 20]);
    expect(dias(1)).toEqual([1, 10, 20, 31]);
    expect(dias(31)).toEqual([1, 10, 20, 31]);
    expect(dias(28, 28)).toEqual([1, 10, 20, 28]);
  });
  it('hoje nunca sai do eixo', () => {
    const [um] = rotulosDosDias({ hoje: 1, ultimo: 31, comUltimo: false, inicio: 54, fim: 326, largura: 36 });
    expect(um).toMatchObject({ dia: 1, x: 72 });
  });
});
