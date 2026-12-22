import { describe, expect, it } from 'vitest';
import { gastoNoMes, resumirOrcamento } from '@/lib/orcamento/calculo';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import type { Lancamento } from '@/lib/folego/tipos';

const estado = (gasto: number, hoje: string, orcamento = 20000) => resumirOrcamento(orcamento, gasto, hoje).estado;

describe('resumirOrcamento: o gasto contra o tempo do mês', () => {
  it('19/12, R$ 142,40 de R$ 200,00: sem aviso, sobram R$ 57,60 para 13 dias', () => {
    expect(resumirOrcamento(20000, 14240, '2026-12-19')).toEqual({
      orcamento: 20000,
      gasto: 14240,
      restante: 5760,
      parteUsada: 0.712,
      parteDoMes: 19 / 31,
      diasRestantes: 13,
      dia: 19,
      diasNoMes: 31,
      estado: 'sem-aviso',
    });
  });

  it('o mesmo gasto avisa no dia 19 e não no dia 29', () => {
    expect(estado(16800, '2026-12-19')).toBe('indo-rapido');
    expect(estado(16800, '2026-12-29')).toBe('sem-aviso');
  });

  it('compra grande no começo do mês: só avisa a partir de 50% do orçamento', () => {
    expect(estado(9000, '2026-12-02')).toBe('sem-aviso');
    expect(estado(10000, '2026-12-02')).toBe('indo-rapido');
  });

  it('usou tudo sem passar: indo rápido, com restante zero; no último dia, sem aviso', () => {
    expect(resumirOrcamento(20000, 20000, '2026-12-19')).toMatchObject({ estado: 'indo-rapido', restante: 0 });
    expect(estado(20000, '2026-12-31')).toBe('sem-aviso');
  });

  it('um centavo acima do orçamento: passou, com restante negativo', () => {
    expect(resumirOrcamento(20000, 20001, '2026-12-19')).toMatchObject({ estado: 'passou', restante: -1 });
  });

  it('fronteira exata de 15 pontos, em inteiros (15/06 é metade do mês)', () => {
    expect(estado(6500, '2027-06-15', 10000)).toBe('indo-rapido');
    expect(estado(6499, '2027-06-15', 10000)).toBe('sem-aviso');
  });
});

describe('gastoNoMes', () => {
  const l = (id: string, parcial: Partial<Lancamento>): Lancamento => ({
    id, tipo: 'gasto', valor: 1000, data: '2026-12-10', descricao: id, criadoEm: '2026-12-10T10:00:00-03:00', categoriaId: 'comida', ...parcial,
  });
  const lancamentos = [
    l('conta', { valor: 1, contaFixaId: 'aluguel', categoriaId: undefined }),
    l('meta', { valor: 2, metaId: 'viagem', categoriaId: undefined }),
    l('entrada', { valor: 4, tipo: 'entrada', categoriaId: undefined }),
    l('mes passado', { valor: 8, data: '2026-11-30' }),
    l('amanha', { valor: 16, data: '2026-12-20' }),
    l('lanche', { valor: 32 }),
    l('excluida', { valor: 64, categoriaId: 'nao-existe' }),
  ];

  it('soma só os gastos do dia a dia da categoria, deste mês, até hoje', () => {
    expect(gastoNoMes(lancamentos, CATEGORIAS_INICIAIS, 'comida', '2026-12-19')).toBe(32);
  });

  it('gasto de categoria excluída conta em Outros', () => {
    expect(gastoNoMes(lancamentos, CATEGORIAS_INICIAIS, 'outros', '2026-12-19')).toBe(64);
  });
});

describe('resumirOrcamento: limites do calendário', () => {
  it('29/02 de ano bissexto é o último dia: o mês inteiro passou, sem aviso por adiantamento', () => {
    const r = resumirOrcamento(20000, 19000, '2028-02-29');
    expect(r).toMatchObject({ dia: 29, diasNoMes: 29, diasRestantes: 1, estado: 'sem-aviso' });
  });
  it('dia 1: um gasto acima de 50% e 15 pontos à frente já avisa', () => {
    expect(resumirOrcamento(20000, 10000, '2026-12-01')).toMatchObject({ dia: 1, diasRestantes: 31, estado: 'indo-rapido' });
    expect(resumirOrcamento(20000, 9000, '2026-12-01').estado).toBe('sem-aviso');
  });
});
