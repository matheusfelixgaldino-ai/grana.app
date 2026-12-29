import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGrana } from '@/lib/dados/store';
import { calcularFolego, contasPendentes } from '@/lib/folego/calculo';
import type { ContaFixa, Lancamento } from '@/lib/folego/tipos';
import { congelarHoje, HOJE, semear } from '../../helpers/dados';

/** R$ 1.000,00 informados em 05/12, às 12h. */
const ajuste = { valor: 100000, definidoEm: '2026-12-05T12:00:00-03:00' };
const DEPOIS = '2026-12-07T10:00:00-03:00';
const ANTES = '2026-12-05T09:00:00-03:00';
const gasto = (extra: Partial<Lancamento> = {}): Lancamento => ({
  id: 'g', tipo: 'gasto', valor: 5000, data: '2026-12-07', descricao: 'Mercado', criadoEm: DEPOIS, categoriaId: 'mercado', ...extra,
});
const ALUGUEL: ContaFixa = { id: 'aluguel', descricao: 'Aluguel', valor: 60000, diaVencimento: 5, desde: '2026-11' };
const pagamento = (extra: Partial<Lancamento> = {}): Lancamento => ({
  id: 'g', tipo: 'gasto', valor: 60000, data: '2026-11-05', descricao: 'Aluguel', criadoEm: '2026-11-05T10:00:00-03:00', contaFixaId: 'aluguel', ...extra,
});

const so = () => useGrana.getState().lancamentos[0];
const editar = (dados: Parameters<ReturnType<typeof useGrana.getState>['editarLancamento']>[1]) => useGrana.getState().editarLancamento('g', dados);
const folego = (hoje = HOJE) => {
  const { contas, metas, lancamentos } = useGrana.getState();
  return calcularFolego({ ajuste, contas, metas, lancamentos, hoje });
};

beforeEach(congelarHoje); // 08/12, 12h
afterEach(() => vi.useRealTimers());

describe('editarLancamento: valor', () => {
  it('de R$ 50,00 para R$ 5,00: o saldo sobe R$ 45,00', () => {
    semear({ ajuste, lancamentos: [gasto()] });
    expect(folego().saldo).toBe(95000);
    editar({ valor: 500 });
    expect(folego().saldo).toBe(99500);
  });
  it('já incluído no saldo informado: o saldo não muda', () => {
    semear({ ajuste, lancamentos: [gasto({ data: '2026-12-05', criadoEm: ANTES })] });
    editar({ valor: 500 });
    expect(so().valor).toBe(500);
    expect(folego().saldo).toBe(100000);
  });
  it('importado de CSV: continua fora do saldo', () => {
    semear({ ajuste, lancamentos: [gasto({ foraDoSaldo: true })] });
    editar({ valor: 500, data: HOJE });
    expect(so().foraDoSaldo).toBe(true);
    expect(folego().saldo).toBe(100000);
  });
  it('zero ou negativo é ignorado', () => {
    semear({ ajuste, lancamentos: [gasto()] });
    editar({ valor: 0 });
    expect(so()).toEqual(gasto());
  });
  it('id e criadoEm não mudam, e sem data nova não há marca', () => {
    semear({ ajuste, lancamentos: [gasto()] });
    editar({ valor: 500, data: '2026-12-07', descricao: 'Feira' });
    expect(so()).toEqual(gasto({ valor: 500, descricao: 'Feira' }));
  });
});

describe('editarLancamento: data (saldo, reservado e gasto de hoje)', () => {
  it('de ontem para hoje: vira gasto de hoje, e não agendado', () => {
    semear({ ajuste, lancamentos: [gasto()] });
    expect(folego()).toMatchObject({ saldo: 95000, reservados: 0, gastoHoje: 0 });
    editar({ data: HOJE });
    expect(folego()).toMatchObject({ saldo: 95000, reservados: 0, gastoHoje: 5000 });
    expect(so().criadoEm).toBe(DEPOIS);
  });
  it('de hoje para o futuro: volta ao saldo, fica reservado e, no dia, é agendado', () => {
    semear({ ajuste, lancamentos: [gasto({ data: HOJE, criadoEm: '2026-12-08T09:00:00-03:00' })] });
    expect(folego()).toMatchObject({ saldo: 95000, reservados: 0, gastoHoje: 5000 });
    editar({ data: '2026-12-20' });
    expect(folego()).toMatchObject({ saldo: 100000, reservados: 5000, gastoHoje: 0 });
    expect(folego('2026-12-20')).toMatchObject({ saldo: 95000, reservados: 0, gastoHoje: 0 });
  });
  it('do futuro para hoje: sai do saldo agora e é gasto de hoje', () => {
    semear({ ajuste, lancamentos: [gasto({ data: '2026-12-20' })] });
    expect(folego()).toMatchObject({ saldo: 100000, reservados: 5000, gastoHoje: 0 });
    editar({ data: HOJE });
    expect(folego()).toMatchObject({ saldo: 95000, reservados: 0, gastoHoje: 5000 });
  });
  it('agendado que só muda de valor continua agendado, também se o valor mudar no dia', () => {
    semear({ ajuste, lancamentos: [gasto({ data: HOJE })] });
    editar({ valor: 700 });
    expect(folego()).toMatchObject({ saldo: 99300, gastoHoje: 0 });
  });
});

describe('editarLancamento: tipo e categoria', () => {
  it('gasto para entrada tira a categoria', () => {
    semear({ ajuste, lancamentos: [gasto()] });
    editar({ tipo: 'entrada', categoriaId: 'mercado' });
    expect(so()).not.toHaveProperty('categoriaId');
    expect(folego().saldo).toBe(105000);
  });
  it('entrada para gasto: a categoria escolhida ou, sem ela, Outros', () => {
    semear({ ajuste, lancamentos: [gasto({ tipo: 'entrada', categoriaId: undefined })] });
    editar({ tipo: 'gasto' });
    expect(so().categoriaId).toBe('outros');
    editar({ categoriaId: 'lazer' });
    expect(so().categoriaId).toBe('lazer');
  });
});

describe('editarLancamento: pagamento de conta e valor guardado', () => {
  const pendentes = () => contasPendentes([ALUGUEL], useGrana.getState().lancamentos, HOJE).map((p) => p.mes);
  it.each([
    ['sem mesConta: grava o mês que já quitava', {}],
    ['com mesConta: ele fica', { mesConta: '2026-11' }],
  ])('%s, e a conta não reabre', (_nome, extra) => {
    semear({ ajuste, contas: [ALUGUEL], lancamentos: [pagamento(extra)] });
    expect(pendentes()).toEqual(['2026-12']);
    editar({ data: '2026-12-02', valor: 59000 });
    expect(so()).toMatchObject({ data: '2026-12-02', valor: 59000, mesConta: '2026-11', contaFixaId: 'aluguel' });
    expect(pendentes()).toEqual(['2026-12']);
  });
  it('só valor e data mudam: tipo, descrição e categoria são ignorados', () => {
    semear({ ajuste, contas: [ALUGUEL], lancamentos: [pagamento({ mesConta: '2026-11' })] });
    editar({ tipo: 'entrada', descricao: 'Outra', categoriaId: 'lazer', valor: 1000 });
    expect(so()).toEqual(pagamento({ mesConta: '2026-11', valor: 1000 }));
  });
  it('guardado para meta: a data fica no mesmo mês, e o vínculo não se perde', () => {
    const guardado = gasto({ metaId: 'viagem', categoriaId: undefined });
    semear({ ajuste, lancamentos: [guardado] });
    editar({ data: '2026-11-30' });
    expect(so()).toEqual(guardado);
    editar({ data: '2026-12-02', valor: 4000 });
    expect(so()).toMatchObject({ data: '2026-12-02', valor: 4000, metaId: 'viagem' });
    expect(so()).not.toHaveProperty('mesConta');
  });
});

describe('editarLancamento: data do pagamento de conta, até o fim do mês atual', () => {
  // Hoje é 08/12; o aluguel de dezembro foi pago hoje, com novembro já quitado.
  const deNovembro = pagamento({ id: 'nov', mesConta: '2026-11' });
  const deDezembro = pagamento({ data: HOJE, criadoEm: '2026-12-08T10:00:00-03:00', mesConta: '2026-12' });
  const semearPago = (l: Lancamento) => semear({ ajuste, contas: [ALUGUEL], lancamentos: [l, l === deDezembro ? deNovembro : { ...deDezembro, id: 'dez' }] });

  it('o último dia do mês atual é aceito', () => {
    semearPago(deDezembro);
    editar({ data: '2026-12-31' });
    expect(so()).toMatchObject({ data: '2026-12-31', mesConta: '2026-12' });
  });
  it('dia 1º do mês seguinte é recusado: nem o lançamento nem o número do dia mudam', () => {
    semearPago(deDezembro);
    const antes = folego();
    editar({ data: '2027-01-01', valor: 100 });
    expect(so()).toEqual(deDezembro);
    expect(folego()).toEqual(antes);
  });
  it('pagamento de um mês anterior pode ser corrigido: o limite é o mês de hoje, não o da conta', () => {
    semearPago({ ...deNovembro, id: 'g' });
    editar({ data: '2026-12-02', valor: 61000 });
    expect(so()).toMatchObject({ data: '2026-12-02', valor: 61000, mesConta: '2026-11' });
    editar({ data: '2026-10-30' });
    expect(so()).toMatchObject({ data: '2026-10-30', mesConta: '2026-11' });
  });
  it('gasto comum continua aceitando o mês seguinte', () => {
    semear({ ajuste, lancamentos: [gasto()] });
    editar({ data: '2027-01-01' });
    expect(so().data).toBe('2027-01-01');
  });
});
