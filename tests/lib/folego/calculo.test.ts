import { describe, it, expect } from 'vitest';
import { CONFIG_FOLEGO } from '@/lib/folego/config';
import type { AjusteSaldo, ContaFixa, Lancamento, Meta } from '@/lib/folego/tipos';
import { calcularFolego, contasPendentes, estadoFolego, ritmoDiario, metasLevamOResto } from '@/lib/folego/calculo';
import { saldoAtual } from '@/lib/folego/saldo';
import { somarDias } from '@/lib/datas';

const HOJE = '2026-12-08'; // 24 dias restantes
const ANTES_DO_AJUSTE = '2026-11-30T00:00:00-03:00';
let seq = 0;

function lanc(tipo: Lancamento['tipo'], data: string, valor: number): Lancamento {
  return { id: `l${++seq}`, tipo, data, valor, descricao: tipo, criadoEm: ANTES_DO_AJUSTE };
}
const gasto = (data: string, valor: number) => lanc('gasto', data, valor);
const importado = (data: string, valor: number): Lancamento => ({ ...gasto(data, valor), criadoEm: `${HOJE}T09:00:00-03:00`, foraDoSaldo: true });
const entrada = (data: string, valor: number) => lanc('entrada', data, valor);

/** Dias atrás do i-ésimo de n gastos: hoje para o primeiro, 29 dias atrás para o último (histórico de 30 dias). */
const espalhar = (i: number, n: number) => (n === 1 ? 0 : Math.round((i * 29) / (n - 1)));

/** n gastos que somam `total`, espalhados pela janela de 30 dias, importados de um CSV hoje (não mexem no saldo). */
function gastos(total: number, n: number): Lancamento[] {
  return Array.from({ length: n }, (_, i) => importado(somarDias(HOJE, -espalhar(i, n)), total / n));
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
    const r = calcularFolego({
      ...base,
      ajuste: { ...ajuste, definidoEm: `${HOJE}T12:00:00-03:00` },
      lancamentos: [{ ...gasto(HOJE, 5000), criadoEm: `${HOJE}T09:00:00-03:00` }],
    });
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
    expect(CONFIG_FOLEGO).toEqual({ limiarFolgado: 1.1, limiarNoLimite: 0.9, janelaRitmoDias: 30, diasEstimativa: 7 });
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
    expect(contasPendentes([aluguel], [pagaNov], HOJE).map((p) => p.conta)).toEqual([aluguel]);
  });

  it('conta vencida e não paga continua pendente', () => {
    const luz: ContaFixa = { id: 'luz', descricao: 'Luz', valor: 15000, diaVencimento: 5 };
    expect(contasPendentes([luz], [], HOJE).map((p) => p.conta)).toEqual([luz]);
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
    expect(saldoAtual(aj, l, HOJE)).toBe(147000);
  });

  it('compara instantes, não texto (fusos diferentes)', () => {
    const aj = { valor: 100000, definidoEm: '2026-12-05T15:00:00.000Z' }; // 12:00 em Brasília
    const l = [{ ...gasto('2026-12-05', 2000), criadoEm: '2026-12-05T11:30:00-03:00' }]; // antes
    expect(saldoAtual(aj, l, HOJE)).toBe(100000);
  });
});

describe('dias de dados (ritmo nos primeiros dias)', () => {
  const ajusteEm = (data: string): AjusteSaldo => ({ valor: 300000, definidoEm: `${data}T09:00:00-03:00` });
  const comAjuste = (data: string, lancamentos: Lancamento[]) =>
    calcularFolego({ ajuste: ajusteEm(data), contas: [], lancamentos, hoje: HOJE });

  it('1 dia: o ritmo é o gasto de hoje, e é estimativa', () => {
    const r = comAjuste(HOJE, [gasto(HOJE, 3000)]);
    expect(r.diasDeDados).toBe(1);
    expect(r.ritmoDiario).toBe(3000);
    expect(r.estimativa).toBe(true);
  });

  it('3 dias: divide por 3, não por 30 (sem falsa folga)', () => {
    const r = comAjuste('2026-12-06', [importado('2026-12-06', 3000), importado('2026-12-07', 3000), importado(HOJE, 3000)]);
    expect(r.diasDeDados).toBe(3);
    expect(r.ritmoDiario).toBe(3000);
    expect(r.estimativa).toBe(true);
    // R$ 3.000 a R$ 30/dia cobrem 100 dias: folgado de verdade. Com R$ 9.000/30 seria R$ 3/dia.
    expect(r.diasCobertos).toBe(100);
  });

  it('7 dias: ainda é estimativa', () => {
    const r = comAjuste('2026-12-02', [gasto('2026-12-02', 7000)]);
    expect(r.diasDeDados).toBe(7);
    expect(r.ritmoDiario).toBe(1000);
    expect(r.estimativa).toBe(true);
  });

  it('8 dias: deixa de ser estimativa', () => {
    const r = comAjuste('2026-12-01', [gasto('2026-12-01', 8000)]);
    expect(r.diasDeDados).toBe(8);
    expect(r.estimativa).toBe(false);
  });

  it('30 dias ou mais: limita à janela de 30', () => {
    const r = comAjuste(HOJE, [gasto(somarDias(HOJE, -45), 99999), gasto(somarDias(HOJE, -20), 30000)]);
    expect(r.diasDeDados).toBe(30);
    expect(r.ritmoDiario).toBe(1000); // só o gasto dentro da janela, ÷ 30
    expect(r.estimativa).toBe(false);
  });

  it('conta a partir do saldo informado quando ele é mais antigo que o primeiro lançamento', () => {
    const r = comAjuste('2026-12-04', [gasto(HOJE, 5000)]);
    expect(r.diasDeDados).toBe(5);
    expect(r.ritmoDiario).toBe(1000);
  });
});

describe('calcularFolego com metas de economia (Fase 5)', () => {
  const viagem: Meta = { id: 'viagem', nome: 'Viagem', valorMensal: 10000 };
  const depois = '2026-12-08T09:00:00-03:00';

  it('meta pendente sai antes da divisão por dia, como uma conta fixa', () => {
    const r = calcularFolego({ ...base, metas: [viagem] });
    expect(r.metasPendentes).toBe(10000);
    expect(r.disponivel).toBe(200000);
    expect(r.cotaDoDia).toBe(8333);
  });

  it('meta maior que o que sobra depois das contas leva só o que sobra: nunca vira dívida', () => {
    const r = calcularFolego({ ...base, metas: [{ ...viagem, valorMensal: 300000 }] });
    expect(r.metasPendentes).toBe(300000);
    expect(r.disponivel).toBe(0);
    expect(metasLevamOResto(r)).toBe(true);
  });

  it('contas já passam do saldo: a dívida é só das contas, e as metas não somam nada a ela', () => {
    const semMeta = calcularFolego({ ...base, ajuste: { ...base.ajuste, valor: 50000 } });
    const r = calcularFolego({ ...base, ajuste: { ...base.ajuste, valor: 50000 }, metas: [viagem] });
    expect(semMeta.disponivel).toBeLessThan(0);
    expect(r.disponivel).toBe(semMeta.disponivel);
    expect(metasLevamOResto(r)).toBe(false);
  });

  it('meta que cabe no saldo: metasLevamOResto é falso', () => {
    expect(metasLevamOResto(calcularFolego({ ...base, metas: [viagem] }))).toBe(false);
  });

  it('sem metas, nada muda', () => {
    const r = calcularFolego(base);
    expect(r.metasPendentes).toBe(0);
    expect(r.disponivel).toBe(210000);
  });

  it('guardar hoje não muda o disponível nem o número do dia: saldo e pendente caem juntos', () => {
    const historico = gastos(210000, 10);
    const antes = calcularFolego({ ...base, lancamentos: historico, metas: [viagem] });
    const guardado: Lancamento = {
      id: 'g', tipo: 'gasto', valor: 10000, data: HOJE, descricao: 'Guardar para Viagem', criadoEm: depois, metaId: 'viagem',
    };
    const r = calcularFolego({ ...base, lancamentos: [...historico, guardado], metas: [viagem] });
    expect(r.saldo).toBe(antes.saldo - 10000);
    expect(r.metasPendentes).toBe(0);
    expect(r.disponivel).toBe(antes.disponivel);
    expect(r.cotaDoDia).toBe(antes.cotaDoDia);
    expect(r.restanteHoje).toBe(antes.restanteHoje);
    expect(r.gastoHoje).toBe(antes.gastoHoje);
    expect(r.ritmoDiario).toBe(antes.ritmoDiario);
  });

  it('mês pulado: a meta não sai do cálculo deste mês', () => {
    const r = calcularFolego({ ...base, metas: [{ ...viagem, pulados: ['2026-12'] }] });
    expect(r.metasPendentes).toBe(0);
    expect(r.disponivel).toBe(210000);
  });
});
