import { describe, it, expect } from 'vitest';
import { formatarBRL, parseSaldoBRL, parseValorBRL, valorFalado } from '@/lib/dinheiro';

describe('formatarBRL', () => {
  it('formata centavos em reais pt-BR', () => {
    expect(formatarBRL(8750)).toBe('R$ 87,50');
    expect(formatarBRL(123456)).toBe('R$ 1.234,56');
    expect(formatarBRL(-458)).toBe('-R$ 4,58');
  });
});

describe('parseValorBRL', () => {
  it('aceita formatos brasileiros e com ponto', () => {
    expect(parseValorBRL('87,50')).toBe(8750);
    expect(parseValorBRL('1.234,56')).toBe(123456);
    expect(parseValorBRL('R$ 1.234,56')).toBe(123456);
    expect(parseValorBRL('1234.5')).toBe(123450);
    expect(parseValorBRL('1.234')).toBe(123400);
    expect(parseValorBRL('87')).toBe(8700);
    expect(parseValorBRL(' 0,99 ')).toBe(99);
  });

  it('rejeita inválidos', () => {
    for (const t of ['', 'abc', '-5', '1,234', '0,005', '1,2,3', '0']) {
      expect(parseValorBRL(t), t).toBeNull();
    }
  });
});

describe('valorFalado', () => {
  it('lê o valor por extenso para leitor de tela', () => {
    expect(valorFalado(8750)).toBe('87 reais e 50 centavos');
    expect(valorFalado(100)).toBe('1 real');
    expect(valorFalado(101)).toBe('1 real e 1 centavo');
    expect(valorFalado(5)).toBe('5 centavos');
    expect(valorFalado(-1230)).toBe('12 reais e 30 centavos');
  });
});

describe('parseSaldoBRL (só nos campos de saldo)', () => {
  it.each([
    ['0', false, 0], ['0,00', true, 0], ['-0', false, 0],
    ['-50', false, -5000], ['50', true, -5000], ['-50', true, -5000], ['50', false, 5000],
    ['−1.234,56', false, -123456], ['-R$ 1.234,56', false, -123456], ['R$ -50', false, -5000],
  ])('%s, com a caixa marcada: %s → %i', (texto, noNegativo, centavos) => {
    // toBe usa Object.is: também recusa o −0.
    expect(parseSaldoBRL(texto, noNegativo)).toBe(centavos);
  });

  it.each(['', ' ', '-', 'R$', '--50', '50-', '5-0', 'abc', '1,234'])('"%s" é erro, com ou sem a caixa', (t) => {
    expect(parseSaldoBRL(t)).toBeNull();
    expect(parseSaldoBRL(t, true)).toBeNull();
  });
});
