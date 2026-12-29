import { describe, expect, it } from 'vitest';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { ondeMaisGastei } from '@/lib/categorias/resumo';
import { gerarDemo } from '@/lib/dados/demo';
import { diasEntre, somarDias, ultimoDiaDoMes } from '@/lib/datas';
import { calcularFolego } from '@/lib/folego/calculo';
import { diasDoMes, lancamentosDoMes, nomesDoDia, previsaoDoMes, primeiroDiaComDados } from '@/lib/folego/mes';
import type { ContaFixa, Lancamento, Meta } from '@/lib/folego/tipos';

let n = 0;
const lanc = (data: string, valor: number, extra: Partial<Lancamento> = {}): Lancamento => ({
  id: `l${n++}`, tipo: 'gasto', valor, data, descricao: 'Café', criadoEm: `${data}T12:00:00-03:00`, ...extra,
});
/** Saldo informado de manhã no dia 1 do mês anterior: tudo o que vem depois sai dele. */
const montar = (hoje: string, lancamentos: Lancamento[], saldoInicial = 100000, e: { contas?: ContaFixa[]; metas?: Meta[]; desde?: string } = {}) => {
  const ajuste = { valor: saldoInicial, definidoEm: `${e.desde ?? `${somarDias(`${hoje.slice(0, 7)}-01`, -5)}`}T08:00:00-03:00` };
  const r = calcularFolego({ ajuste, contas: e.contas ?? [], metas: e.metas, lancamentos, hoje });
  return { r, dias: diasDoMes({ ajuste, lancamentos, hoje, saldo: r.saldo }), previsao: previsaoDoMes(r, hoje) };
};
const por = (dias: { dia: number; saldo: number; gasto: number }[], dia: number) => {
  const d = dias.find((x) => x.dia === dia)!;
  return [d.gasto, d.saldo];
};

describe('diasDoMes', () => {
  it.each([['2027-02-28', 28], ['2026-12-31', 31]])('mês inteiro até %s: %i dias', (hoje, total) => {
    const { dias, r } = montar(hoje, [lanc(`${hoje.slice(0, 7)}-02`, 1000)]);
    expect(dias.map((d) => d.dia)).toEqual(Array.from({ length: total }, (_, i) => i + 1));
    expect(dias.at(-1)!.saldo).toBe(r.saldo);
  });

  it('dia 1: só hoje, com o saldo de calcularFolego', () => {
    const { dias, r } = montar('2026-12-01', [lanc('2026-12-01', 1500), lanc('2026-11-28', 700)]);
    expect(dias).toEqual([{ data: '2026-12-01', dia: 1, gasto: 1500, saldo: r.saldo }]);
  });

  it('entrada no meio do mês: o saldo sobe no dia dela, e o gasto não muda', () => {
    const { dias } = montar('2026-12-10', [lanc('2026-12-03', 2000), lanc('2026-12-05', 35000, { tipo: 'entrada' }), lanc('2026-12-08', 500)]);
    expect(por(dias, 2)).toEqual([0, 100000]);
    expect(por(dias, 3)).toEqual([2000, 98000]);
    expect(por(dias, 4)).toEqual([0, 98000]);
    expect(por(dias, 5)).toEqual([0, 133000]);
    expect(por(dias, 10)).toEqual([0, 132500]);
  });

  it('conta fixa paga e meta guardada mexem no saldo, não no gasto do dia', () => {
    const { dias } = montar('2026-12-10', [
      lanc('2026-12-04', 9000, { contaFixaId: 'luz' }),
      lanc('2026-12-06', 15000, { metaId: 'viagem' }),
      lanc('2026-12-06', 300),
    ]);
    expect(por(dias, 3)).toEqual([0, 100000]);
    expect(por(dias, 4)).toEqual([0, 91000]);
    expect(por(dias, 6)).toEqual([300, 75700]);
  });

  it('saldo negativo e valores de R$ 12.345,67', () => {
    const { dias } = montar('2026-12-10', [lanc('2026-12-05', 1234567)], 1000000);
    expect(por(dias, 4)).toEqual([0, 1000000]);
    expect(por(dias, 5)).toEqual([1234567, -234567]);
  });

  it('sem gastos: saldo parado desde o dia informado', () => {
    const { dias, previsao } = montar('2026-12-10', [], 50000, { desde: '2026-12-08' });
    expect(dias.map((d) => [d.dia, d.gasto, d.saldo])).toEqual([[8, 0, 50000], [9, 0, 50000], [10, 0, 50000]]);
    expect(previsao).toBeNull();
  });

  it('começa no lançamento mais antigo quando ele vem antes do saldo informado, como diasDeDados', () => {
    const antigo = lanc('2026-12-06', 800, { criadoEm: '2026-12-08T07:00:00-03:00' });
    const { dias, r } = montar('2026-12-10', [antigo], 50000, { desde: '2026-12-08' });
    expect(dias[0]).toEqual({ data: '2026-12-06', dia: 6, gasto: 800, saldo: 50000 });
    expect(dias).toHaveLength(r.diasDeDados);
  });

  it('saldo informado com o relógio adiantado: o primeiro dia nunca passa de hoje', () => {
    expect(primeiroDiaComDados({ valor: 0, definidoEm: '2026-12-20T08:00:00-03:00' }, [], '2026-12-10')).toBe('2026-12-10');
  });

  it('lançamento com data futura: ela ainda não chegou, então nem hoje nem os dias anteriores o contam', () => {
    const { dias, r } = montar('2026-12-10', [lanc('2026-12-09', 100), lanc('2026-12-15', 5000)]);
    expect(dias.at(-1)).toMatchObject({ dia: 10, gasto: 0, saldo: r.saldo });
    expect(por(dias, 9)).toEqual([100, 99900]);
    expect(lancamentosDoMes([lanc('2026-12-15', 5000), lanc('2026-11-30', 1)], '2026-12-10')).toEqual([]);
  });

  // Saldo de R$ 1.000,00 informado em 10/12; R$ 100,00 em 05/12, registrado no dia; R$ 500,00 com data 28/12.
  it.each([
    ['ainda por vir, registrado antes do saldo: não conta em dia nenhum', '2026-12-09', '2026-12-15', { 5: 100000, 9: 100000, 12: 100000, 15: 100000 }],
    ['ainda por vir, registrado depois do saldo: também não', '2026-12-11', '2026-12-15', { 5: 100000, 9: 100000, 12: 100000, 15: 100000 }],
    ['com a data já passada, registrado antes do saldo: sai no dia dele', '2026-12-09', '2026-12-30', { 9: 100000, 12: 100000, 20: 100000, 27: 100000, 28: 50000, 30: 50000 }],
    ['com a data já passada, registrado depois do saldo: sai no dia dele', '2026-12-11', '2026-12-30', { 9: 100000, 12: 100000, 27: 100000, 28: 50000, 30: 50000 }],
  ])('gasto com data futura %s', (_nome, registrado, hoje, esperado) => {
    const { dias, r } = montar(hoje, [lanc('2026-12-05', 10000), lanc('2026-12-28', 50000, { criadoEm: `${registrado}T12:00:00-03:00` })], 100000, { desde: '2026-12-10' });
    expect(Object.fromEntries(Object.keys(esperado).map((d) => [d, por(dias, Number(d))[1]]))).toEqual(esperado);
    expect(dias.at(-1)!.saldo).toBe(r.saldo);
  });

  it.each(['2026-12-28', '2027-01-05', '2027-01-08'])('conta atrasada que já tinha saído do saldo não desenha queda no dia do toque (saldo informado em %s)', (informado) => {
    const ajuste = { valor: 100000, definidoEm: `${informado}T08:00:00-03:00` };
    const pagamento = lanc('2027-01-05', 60000, { contaFixaId: 'aluguel', mesConta: '2026-12', foraDoSaldo: true });
    const dias = diasDoMes({ ajuste, lancamentos: [lanc('2026-12-20', 1000, { foraDoSaldo: true }), pagamento], hoje: '2027-01-09', saldo: 100000 });
    expect(dias.map((d) => d.saldo)).toEqual(Array(9).fill(100000));
  });

  it('a soma dos gastos do mês é o total de "Onde mais foi este mês"', () => {
    for (let i = 0; i < 40; i++) {
      const hoje = somarDias('2026-12-01', i);
      const demo = gerarDemo(hoje, new Date(`${hoje}T12:00:00-03:00`));
      const { saldo } = calcularFolego({ ...demo, hoje });
      const soma = diasDoMes({ ...demo, hoje, saldo }).reduce((s, d) => s + d.gasto, 0);
      expect(soma).toBe(ondeMaisGastei(demo.lancamentos, CATEGORIAS_INICIAIS, hoje).reduce((s, c) => s + c.total, 0));
    }
  });
});

describe('previsaoDoMes', () => {
  const conta: ContaFixa = { id: 'luz', descricao: 'Luz', valor: 20000, diaVencimento: 20 };

  it('o dinheiro acaba antes: zero, na posição que a régua cobre', () => {
    // Do dia 1 ao 10: R$ 10,00 por dia; sobram R$ 100,00 = 10 dias, contando hoje.
    const { previsao, r } = montar('2026-12-10', Array.from({ length: 10 }, (_, i) => lanc(`2026-12-${String(i + 1).padStart(2, '0')}`, 1000)), 20000, { desde: '2026-12-01' });
    expect(r.diasCobertos).toBe(10);
    expect(previsao).toEqual({ posicao: 19, valor: 0 });
  });

  it('chega ao fim do mês: o que sobra depois do ritmo e da conta ainda pendente', () => {
    const { previsao, r } = montar('2026-12-10', [lanc('2026-12-10', 1000)], 101000, { desde: '2026-12-10', contas: [conta] });
    expect(r.saldo).toBe(100000);
    expect(previsao).toEqual({ posicao: 31, valor: 80000 - 1000 * 22 });
  });

  it('fevereiro termina no dia 28', () => {
    expect(montar('2027-02-10', [lanc('2027-02-10', 100)]).previsao!.posicao).toBe(28);
  });

  it('sem previsão: último dia, disponível zero ou negativo, sem ritmo, ou acaba hoje', () => {
    expect(montar('2026-12-31', [lanc('2026-12-30', 100)]).previsao).toBeNull();
    expect(montar('2026-12-10', [lanc('2026-12-10', 100)], 20100, { contas: [conta] }).previsao).toBeNull();
    expect(montar('2026-12-10', [lanc('2026-12-10', 100)], 5000, { contas: [conta] }).previsao).toBeNull();
    expect(montar('2026-12-10', []).previsao).toBeNull();
    // Gasta R$ 50,00 por dia e só tem R$ 20,00: não passa de hoje.
    expect(montar('2026-12-10', [lanc('2026-12-10', 5000)], 7000, { desde: '2026-12-10' }).previsao).toBeNull();
  });

  it('termina no mesmo dia que a régua indica', () => {
    let acabam = 0;
    for (const mes of ['2026-12', '2027-02'])
      for (let dia = 1; dia < 28; dia++)
        for (const saldo of [500, 3000, 12345, 40000, 1234567]) {
          const hoje = `${mes}-${String(dia).padStart(2, '0')}`;
          const { r, previsao } = montar(hoje, [lanc(hoje, 1700)], saldo + 1700, { desde: somarDias(hoje, -2) });
          if (!previsao) continue;
          const ultimo = diasEntre(`${mes}-01`, ultimoDiaDoMes(hoje)) + 1;
          expect(Math.floor(previsao.posicao + 1e-9)).toBe(ultimo - r.diasFaltando);
          expect(previsao.valor).toBeGreaterThanOrEqual(0);
          if (r.diasFaltando > 0) {
            acabam++;
            expect(previsao.valor).toBe(0);
          }
        }
    expect(acabam).toBeGreaterThan(20);
  });
});

it('nomesDoDia: até 2 nomes, com a marca do que não é gasto do dia a dia', () => {
  const dia = '2026-12-05';
  const ls = [
    lanc(dia, 1, { descricao: 'Streaming', contaFixaId: 'c' }),
    lanc(dia, 1, { descricao: 'Pix da vó', tipo: 'entrada' }),
    lanc(dia, 1, { descricao: 'Guardar para Viagem', metaId: 'm' }),
    lanc('2026-12-06', 1),
  ];
  expect(nomesDoDia(ls, dia)).toEqual({ nomes: ['Streaming (conta fixa)', 'Pix da vó (entrada)'], mais: 1 });
  expect(nomesDoDia(ls, dia, 3).nomes[2]).toBe('Guardar para Viagem (meta)');
  expect(nomesDoDia(ls, '2026-12-07')).toEqual({ nomes: [], mais: 0 });
});
