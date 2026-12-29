import { describe, expect, it } from 'vitest';
import { calcularFolego, metasLevamOResto } from '@/lib/folego/calculo';
import { saldoAtual } from '@/lib/folego/saldo';
import { diasDoMes } from '@/lib/folego/mes';
import type { AjusteSaldo, Lancamento, Meta } from '@/lib/folego/tipos';

/** R$ 1.000,00 informados em 10/12, às 12h. */
const ajuste: AjusteSaldo = { valor: 100000, definidoEm: '2026-12-10T12:00:00-03:00' };
const ANTES = '2026-12-10T09:00:00-03:00';
const DEPOIS = '2026-12-10T15:00:00-03:00';
const lanc = (data: string, valor: number, extra: Partial<Lancamento> = {}): Lancamento => ({
  id: data, tipo: 'gasto', valor, data, descricao: 'Presente', criadoEm: DEPOIS, ...extra,
});
const folego = (hoje: string, lancamentos: Lancamento[], e: { ajuste?: AjusteSaldo; metas?: Meta[] } = {}) =>
  calcularFolego({ ajuste, contas: [], lancamentos, hoje, ...e });

describe('gasto com data futura', () => {
  describe.each([['depois do saldo', DEPOIS], ['antes do saldo', ANTES]])('R$ 300,00 para 20/12, registrado %s', (_nome, criadoEm) => {
    const ls = [lanc('2026-12-20', 30000, { criadoEm })];
    it.each([
      ['2026-12-10', 100000, 30000, 3181],
      ['2026-12-19', 100000, 30000, 5384],
      ['2026-12-20', 70000, 0, 5833],
      ['2026-12-21', 70000, 0, 6363],
    ])('em %s: saldo %i, reservados %i, %i por dia, sem gasto de hoje', (hoje, saldo, reservados, porDia) => {
      expect(folego(hoje, ls)).toMatchObject({ saldo, reservados, disponivel: 70000, cotaDoDia: porDia, restanteHoje: porDia, gastoHoje: 0 });
    });

    it('o gráfico conta a mesma história que o número', () => {
      const saldo = folego('2026-12-21', ls).saldo;
      const dias = diasDoMes({ ajuste, lancamentos: ls, hoje: '2026-12-21', saldo });
      expect(dias.map((d) => d.saldo)).toEqual([...Array(10).fill(100000), 70000, 70000]);
      expect(diasDoMes({ ajuste, lancamentos: ls, hoje: '2026-12-12', saldo: 100000 }).map((d) => d.saldo)).toEqual([100000, 100000, 100000]);
    });
  });

  it('gasto registrado no próprio dia continua sendo gasto de hoje', () => {
    expect(folego('2026-12-20', [lanc('2026-12-20', 1000, { criadoEm: '2026-12-20T09:00:00-03:00' })])).toMatchObject({ gastoHoje: 1000 });
  });

  it('gasto do mês seguinte só fica reservado quando o mês chega', () => {
    const ls = [lanc('2027-01-05', 30000)];
    expect(folego('2026-12-31', ls)).toMatchObject({ saldo: 100000, reservados: 0, disponivel: 100000 });
    expect(folego('2027-01-01', ls)).toMatchObject({ saldo: 100000, reservados: 30000, disponivel: 70000 });
  });

  it('saldo novo já inclui o que foi registrado antes, com data até aquele dia; o posterior continua agendado', () => {
    const ls = [lanc('2026-12-15', 5000), lanc('2026-12-20', 30000)];
    const novo = { valor: 80000, definidoEm: '2026-12-15T12:00:00-03:00' };
    expect(folego('2026-12-15', ls, { ajuste: novo })).toMatchObject({ saldo: 80000, reservados: 30000 });
    expect(folego('2026-12-20', ls, { ajuste: novo })).toMatchObject({ saldo: 50000, reservados: 0 });
  });

  it('o que está reservado sai antes das metas, que nunca levam mais do que sobra', () => {
    const metas: Meta[] = [{ id: 'v', nome: 'Viagem', valorMensal: 90000 }];
    const r = folego('2026-12-10', [lanc('2026-12-20', 30000)], { metas });
    expect([r.disponivel, metasLevamOResto(r)]).toEqual([0, true]);
    expect(metasLevamOResto(folego('2026-12-10', [lanc('2026-12-20', 100000)], { metas }))).toBe(false);
  });
});

describe('entrada com data futura', () => {
  const inicial = { ...ajuste, valor: 30000 };
  it.each([DEPOIS, ANTES])('R$ 300,00 de saldo e R$ 800,00 para 20/12 (registrada em %s): só conta no dia', (criadoEm) => {
    const ls = [lanc('2026-12-20', 80000, { tipo: 'entrada', criadoEm })];
    expect(folego('2026-12-19', ls, { ajuste: inicial })).toMatchObject({ saldo: 30000, reservados: 0, disponivel: 30000 });
    expect(folego('2026-12-20', ls, { ajuste: inicial }).saldo).toBe(110000);
  });
});

describe('foraDoSaldo', () => {
  it('nunca mexe no saldo nem fica reservado, em nenhuma data, mesmo registrado depois do saldo', () => {
    const ls = ['2026-12-08', '2026-12-10', '2026-12-15', '2026-12-28'].map((d) => lanc(d, 10000, { foraDoSaldo: true }));
    for (const hoje of ['2026-12-10', '2026-12-15', '2026-12-31']) {
      expect(saldoAtual(ajuste, ls, hoje)).toBe(100000);
      expect(folego(hoje, ls).reservados).toBe(0);
    }
    // O de 08/12 já vinha no valor informado: antes dele, havia mais dinheiro. Os de depois não mudam o gráfico.
    const dias = diasDoMes({ ajuste, lancamentos: ls, hoje: '2026-12-31', saldo: 100000 });
    expect(new Set(dias.filter((d) => d.dia >= 10).map((d) => d.saldo))).toEqual(new Set([100000]));
  });
});
