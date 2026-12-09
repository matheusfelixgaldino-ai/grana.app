import { describe, it, expect } from 'vitest';
import { CONFIG_FOLEGO } from '@/lib/folego/config';
import type { AjusteSaldo, ContaFixa, Lancamento } from '@/lib/folego/tipos';
import { calcularFolego, contasPendentes, estadoFolego, ritmoDiario, saldoAtual } from '@/lib/folego/calculo';
import { somarDias } from '@/lib/datas';

const HOJE = '2026-12-08'; // 24 dias restantes
const ANTES_DO_AJUSTE = '2026-11-30T00:00:00-03:00';
let seq = 0;

function lanc(tipo: Lancamento['tipo'], data: string, valor: number): Lancamento {
  return { id: `l${++seq}`, tipo, data, valor, descricao: tipo, criadoEm: ANTES_DO_AJUSTE };
}
const gasto = (data: string, valor: number) => lanc('gasto', data, valor);
const entrada = (data: string, valor: number) => lanc('entrada', data, valor);

/** n gastos que somam `total`, em dias distintos dentro da janela, criados antes do ajuste (não mexem no saldo). */
function gastos(total: number, n: number): Lancamento[] {
  return Array.from({ length: n }, (_, i) => gasto(somarDias(HOJE, -i), total / n));
}

const aluguel: ContaFixa = { id: 'aluguel', descricao: 'Aluguel', valor: 90000, diaVencimento: 10 };
const ajuste: AjusteSaldo = { valor: 300000, definidoEm: '2026-12-01T10:00:00-03:00' };
const base = { ajuste, contas: [aluguel], lancamentos: [] as Lancamento[], hoje: HOJE };

describe('calcularFolego', () => {
  it('R$ por dia desconta contas pendentes', () => {
    const r = calcularFolego(base);
    expect(r.saldo).toBe(300000);
    expect(r.contasPendentes).toBe(90000);
    expect(r.disponivel).toBe(210000);
    expect(r.diasRestantes).toBe(24);
    expect(r.cotaDoDia).toBe(8750);
    expect(r.gastoHoje).toBe(0);
    expect(r.restanteHoje).toBe(8750);
  });

  it('no limite: ritmo 8000/dia → 26,25 dias → cobertura 1,09375', () => {
    const r = calcularFolego({ ...base, lancamentos: gastos(240000, 12) });
    expect(r.ritmoDiario).toBe(8000);
    expect(r.diasCobertos).toBeCloseTo(26.25);
    expect(r.cobertura).toBeCloseTo(1.09375);
    expect(r.estado).toBe('no-limite');
    expect(r.diasSobra).toBe(2);
    expect(r.diasFaltando).toBe(0);
  });

  it('folgado: ritmo 7000/dia → cobertura 1,25', () => {
    const r = calcularFolego({ ...base, lancamentos: gastos(210000, 10) });
    expect(r.cobertura).toBeCloseTo(1.25);
    expect(r.estado).toBe('folgado');
    expect(r.diasSobra).toBe(6);
  });

  it('apertado: ritmo 10000/dia → 21 dias → faltam 3', () => {
    const r = calcularFolego({ ...base, lancamentos: gastos(300000, 10) });
    expect(r.cobertura).toBeCloseTo(0.875);
    expect(r.estado).toBe('apertado');
    expect(r.diasFaltando).toBe(3);
    expect(r.diasSobra).toBe(0);
  });

  it('janela configurável via config', () => {
    const r = calcularFolego(
      { ...base, lancamentos: [gasto('2026-12-02', 70000), gasto('2026-12-01', 99999)] },
      { ...CONFIG_FOLEGO, janelaRitmoDias: 7 },
    );
    expect(r.ritmoDiario).toBe(10000);
  });

  it('sem histórico: estado null, sem quebrar', () => {
    const r = calcularFolego(base);
    expect(r.ritmoDiario).toBe(0);
    expect(r.diasCobertos).toBeNull();
    expect(r.cobertura).toBeNull();
    expect(r.estado).toBeNull();
    expect(r.diasSobra).toBe(0);
    expect(r.diasFaltando).toBe(0);
  });

  it('disponível negativo: apertado e cobertura 0, mesmo sem histórico', () => {
    const r = calcularFolego({ ...base, ajuste: { ...ajuste, valor: 80000 } });
    expect(r.disponivel).toBe(-10000);
    expect(r.diasCobertos).toBe(0);
    expect(r.cobertura).toBe(0);
    expect(r.estado).toBe('apertado');
    expect(r.diasFaltando).toBe(24);
  });

  it('disponível zero: apertado', () => {
    const r = calcularFolego({ ...base, ajuste: { ...ajuste, valor: 90000 }, lancamentos: gastos(30000, 10) });
    expect(r.disponivel).toBe(0);
    expect(r.estado).toBe('apertado');
  });
});

describe('cota do dia', () => {
  const DEPOIS = '2026-12-08T09:00:00-03:00'; // registrado depois do ajuste: já saiu do saldo
  const gastoDepois = (data: string, valor: number, extra: Partial<Lancamento> = {}): Lancamento => ({
    ...gasto(data, valor), criadoEm: DEPOIS, ...extra,
  });

  it('gasto de hoje sai da cota de hoje, não é diluído no mês', () => {
    const r = calcularFolego({ ...base, lancamentos: [gastoDepois(HOJE, 5000)] });
    expect(r.disponivel).toBe(205000);
    expect(r.gastoHoje).toBe(5000);
    expect(r.cotaDoDia).toBe(8750); // (205000 + 5000) / 24
    expect(r.restanteHoje).toBe(3750);
  });

  it('passou da cota: restante negativo', () => {
    const r = calcularFolego({ ...base, lancamentos: [gastoDepois(HOJE, 10000)] });
    expect(r.restanteHoje).toBe(-1250);
  });

  it('gasto de ontem já reduz a cota de hoje', () => {
    const r = calcularFolego({ ...base, lancamentos: [gastoDepois('2026-12-07', 5000)] });
    expect(r.gastoHoje).toBe(0);
    expect(r.cotaDoDia).toBe(8541); // floor(205000 / 24)
    expect(r.restanteHoje).toBe(8541);
  });

  it('gasto de hoje registrado antes de atualizar o saldo: já saiu do saldo e conta no gasto de hoje', () => {
    // O saldo informado já não tem os R$ 50; somá-los de volta dá o dinheiro do começo do dia.
    const r = calcularFolego({ ...base, lancamentos: [gasto(HOJE, 5000)] }); // criadoEm antes do ajuste
    expect(r.disponivel).toBe(210000);
    expect(r.gastoHoje).toBe(5000);
    expect(r.cotaDoDia).toBe(8958); // floor(215000 / 24)
    expect(r.restanteHoje).toBe(3958);
  });

  it('conta fixa paga hoje e entradas não entram no gasto de hoje', () => {
    const r = calcularFolego({
      ...base,
      lancamentos: [
        gastoDepois(HOJE, 90000, { contaFixaId: 'aluguel' }),
        { ...entrada(HOJE, 20000), criadoEm: DEPOIS },
      ],
    });
    expect(r.gastoHoje).toBe(0);
    expect(r.disponivel).toBe(230000);
    expect(r.cotaDoDia).toBe(9583);
  });
});

describe('estadoFolego', () => {
  it.each([
    [1.1, 'folgado'],
    [1.0999, 'no-limite'],
    [1.0, 'no-limite'],
    [0.9, 'no-limite'],
    [0.8999, 'apertado'],
    [0, 'apertado'],
  ] as const)('estadoFolego(%s) = %s', (c, e) => {
    expect(estadoFolego(c)).toBe(e);
  });

  it('cobertura calculada exatamente nos limiares (22/20 e 18/20)', () => {
    expect(estadoFolego(22 / 20)).toBe('folgado');
    expect(estadoFolego(18 / 20)).toBe('no-limite');
  });

  it('limiares configuráveis', () => {
    const cfg = { ...CONFIG_FOLEGO, limiarFolgado: 1.2, limiarNoLimite: 1.0 };
    expect(estadoFolego(1.1, cfg)).toBe('no-limite');
    expect(estadoFolego(0.95, cfg)).toBe('apertado');
  });

  it('valores padrão vêm do PRODUCT.md', () => {
    expect(CONFIG_FOLEGO).toEqual({ limiarFolgado: 1.1, limiarNoLimite: 0.9, janelaRitmoDias: 30 });
  });
});

describe('ritmoDiario', () => {
  it('janela de 30 dias: inclui 09/11, exclui 08/11, futuro, entradas e contas fixas', () => {
    const l = [
      gasto('2026-11-09', 3000),
      gasto('2026-11-08', 99999),
      gasto('2026-12-09', 99999),
      entrada('2026-12-01', 99999),
      { ...gasto('2026-12-05', 99999), contaFixaId: 'aluguel' },
    ];
    expect(ritmoDiario(l, HOJE)).toBe(100);
    expect(ritmoDiario(l, HOJE, 10)).toBe(0);
  });
});

describe('contasPendentes', () => {
  it('conta paga no mês sai das pendentes; paga no mês anterior não', () => {
    const pagaDez = { ...gasto('2026-12-05', 90000), contaFixaId: 'aluguel' };
    const pagaNov = { ...gasto('2026-11-10', 90000), contaFixaId: 'aluguel' };
    expect(contasPendentes([aluguel], [pagaDez], HOJE)).toEqual([]);
    expect(contasPendentes([aluguel], [pagaNov], HOJE)).toEqual([aluguel]);
  });

  it('conta vencida e não paga continua pendente', () => {
    const luz: ContaFixa = { id: 'luz', descricao: 'Luz', valor: 15000, diaVencimento: 5 };
    expect(contasPendentes([luz], [], HOJE)).toEqual([luz]);
  });
});

describe('saldoAtual', () => {
  it('só conta lançamentos posteriores ao ajuste', () => {
    const aj = { valor: 100000, definidoEm: '2026-12-05T12:00:00-03:00' };
    const l = [
      { ...gasto('2026-12-05', 2000), criadoEm: '2026-12-05T11:00:00-03:00' },
      { ...gasto('2026-12-05', 3000), criadoEm: '2026-12-05T13:00:00-03:00' },
      { ...entrada('2026-12-06', 50000), criadoEm: '2026-12-06T09:00:00-03:00' },
    ];
    expect(saldoAtual(aj, l)).toBe(147000);
  });

  it('compara instantes, não texto (fusos diferentes)', () => {
    const aj = { valor: 100000, definidoEm: '2026-12-05T15:00:00.000Z' }; // 12:00 em Brasília
    const l = [{ ...gasto('2026-12-05', 2000), criadoEm: '2026-12-05T11:30:00-03:00' }]; // antes
    expect(saldoAtual(aj, l)).toBe(100000);
  });
});
