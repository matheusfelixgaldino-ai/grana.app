import { describe, it, expect } from 'vitest';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { ondeMaisGastei } from '@/lib/categorias/resumo';
import type { Lancamento } from '@/lib/folego/tipos';

let n = 0;
const l = (p: Partial<Lancamento>): Lancamento => ({
  id: `l${n++}`, tipo: 'gasto', valor: 100, data: '2026-12-10', descricao: 'x', criadoEm: '2026-12-10T10:00:00-03:00', ...p,
});
const HOJE = '2026-12-15';
const resumo = (ls: Lancamento[], hoje = HOJE) =>
  ondeMaisGastei(ls, CATEGORIAS_INICIAIS, hoje).map((i) => [i.categoria.id, i.total]);

describe('ondeMaisGastei', () => {
  it('soma só os gastos variáveis do mês até hoje', () => {
    expect(resumo([
      l({ categoriaId: 'comida', valor: 1000 }),
      l({ categoriaId: 'comida', valor: 500, data: '2026-12-01' }),
      l({ categoriaId: 'comida', valor: 9999, data: '2026-11-30' }),
      l({ categoriaId: 'comida', valor: 9999, data: '2026-12-16' }),
      l({ tipo: 'entrada', valor: 9999 }),
      l({ categoriaId: 'comida', valor: 9999, contaFixaId: 'aluguel' }),
      l({ categoriaId: 'transporte', valor: 440 }),
    ])).toEqual([['comida', 1500], ['transporte', 440]]);
  });

  it('gasto sem categoria, ou de categoria excluída, soma em Outros', () => {
    expect(resumo([l({ valor: 300 }), l({ categoriaId: 'apagada', valor: 200 })])).toEqual([['outros', 500]]);
  });

  it('a soma das partes é 1', () => {
    const itens = ondeMaisGastei(
      [l({ categoriaId: 'comida', valor: 333 }), l({ categoriaId: 'lazer', valor: 333 }), l({ categoriaId: 'saude', valor: 334 })],
      CATEGORIAS_INICIAIS, HOJE,
    );
    expect(Math.abs(itens.reduce((s, i) => s + i.parte, 0) - 1)).toBeLessThan(1e-9);
    expect(itens[0].parte).toBeCloseTo(0.334);
  });

  it('empate ordena pelo nome', () => {
    expect(resumo([
      l({ categoriaId: 'transporte', valor: 500 }),
      l({ categoriaId: 'lazer', valor: 500 }),
      l({ categoriaId: 'comida', valor: 500 }),
    ]).map(([id]) => id)).toEqual(['comida', 'lazer', 'transporte']);
  });

  it('virada do mês: dia 1 sem gastos em dezembro não mostra novembro', () => {
    expect(resumo([l({ categoriaId: 'comida', data: '2026-11-28' })], '2026-12-01')).toEqual([]);
  });
});
