import { describe, expect, it } from 'vitest';
import { deslocamentos, larguraEm, lerCurva, semVales } from '@/lib/movimento/casas';

/** Larguras parecidas com as da Bricolage: o "1" tem metade das outras. */
const L = [60, 30, 55, 56, 60, 56, 59, 49, 61, 60];
const linear = (t: number) => Math.min(1, Math.max(0, t));

describe('número que rola: espaço de cada casa', () => {
  it('a curva começa em 0, termina em 1 e só avança', () => {
    const c = lerCurva('cubic-bezier(.22,1,.36,1)');
    const v = Array.from({ length: 21 }, (_, i) => c(i / 20));
    expect([v[0], v[20], c(-1), c(2)]).toEqual([0, 1, 0, 1]);
    expect(v.every((x, i) => !i || x >= v[i - 1])).toBe(true);
    expect(v[5]).toBeGreaterThan(0.7);
    expect(lerCurva('ease-out')(0.5)).toBe(0.5);
  });

  it('parada num dígito, a casa tem a largura dele; no meio do caminho, a do mais largo', () => {
    L.forEach((l, d) => expect(larguraEm(d, L)).toBe(l));
    expect(larguraEm(1.5, L)).toBe(55);
    expect(larguraEm(0.5, L)).toBe(60);
    expect([larguraEm(1, L, 4), larguraEm(1.5, L, 4)]).toEqual([30, 59]);
  });

  it('a casa abre e fecha uma vez só', () => {
    expect(semVales([60, 30, 55, 60, 59])).toEqual([60, 60, 60, 60, 59]);
    expect(semVales([30, 60, 30, 61, 30])).toEqual([30, 60, 60, 61, 30]);
  });

  it('de 16 para 11: parte do lugar de antes, abre espaço para o que passa e termina no lugar', () => {
    const digito = (de: number, para: number) => ({ de, para, larguras: L });
    // O centro do segundo dígito e a vírgula partem de onde estavam com o "6".
    const [d1, d2, virgula] = deslocamentos([{ inicio: 0, digito: digito(1, 1) }, { inicio: 14.5, digito: digito(6, 1) }, { inicio: 29 }], linear);
    expect(d1.every((x) => x === 0)).toBe(true);
    expect([d2[0], virgula[0]]).toEqual([14.5, 29]);
    expect([d2.at(-1), virgula.at(-1)]).toEqual([0, 0]);
    // Enquanto o "3" e o "2" passam, a vírgula continua afastada.
    expect(virgula[Math.floor(virgula.length * 0.6)]).toBeGreaterThan(24);
  });

  it('interrompida, continua de onde estava', () => {
    const [d] = deslocamentos([{ inicio: 7, digito: { de: 3.4, para: 1, larguras: L } }], linear);
    expect(d[0]).toBeCloseTo(7);
    expect(d.at(-1)).toBeCloseTo(0);
  });

  it('interrompida com uma casa em 9 ou 0, o arredondamento da tela não tira o deslize das seguintes', () => {
    for (const [de, para] of [[9.000000000000002, 9], [-0.000000000000002, 0]]) {
      const [, virgula] = deslocamentos([{ inicio: 0, digito: { de, para, larguras: L } }, { inicio: 5 }], linear);
      expect(virgula[0]).toBeCloseTo(5);
      expect(virgula.every(Number.isFinite)).toBe(true);
    }
  });
});
