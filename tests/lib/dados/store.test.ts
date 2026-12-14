import { beforeEach, describe, it, expect } from 'vitest';
import { useGrana } from '@/lib/dados/store';
import { contasPendentes, saldoAtual } from '@/lib/folego/calculo';

const VAZIO = { ajuste: null, contas: [], lancamentos: [], demo: false };

beforeEach(() => {
  useGrana.setState(VAZIO);
});

describe('useGrana', () => {
  it('definirSaldo grava o valor e o instante', () => {
    useGrana.getState().definirSaldo(300000);
    const { ajuste } = useGrana.getState();
    expect(ajuste?.valor).toBe(300000);
    expect(Number.isNaN(Date.parse(ajuste!.definidoEm))).toBe(false);
  });

  it('adicionarLancamento gera id e criadoEm', () => {
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 4590, data: '2026-12-08', descricao: 'Mercado' });
    const [l] = useGrana.getState().lancamentos;
    expect(l.id).toBeTruthy();
    expect(l.criadoEm).toBeTruthy();
    expect(l).toMatchObject({ tipo: 'gasto', valor: 4590, data: '2026-12-08', descricao: 'Mercado' });
  });

  it('adicionarLancamentos importa em lote com ids distintos', () => {
    useGrana.getState().adicionarLancamentos([
      { tipo: 'gasto', valor: 100, data: '2026-12-01', descricao: 'a' },
      { tipo: 'entrada', valor: 200, data: '2026-12-02', descricao: 'b' },
    ]);
    const ids = useGrana.getState().lancamentos.map((l) => l.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('removerLancamento remove só o alvo', () => {
    const s = useGrana.getState();
    s.adicionarLancamento({ tipo: 'gasto', valor: 1, data: '2026-12-08', descricao: 'a' });
    s.adicionarLancamento({ tipo: 'gasto', valor: 2, data: '2026-12-08', descricao: 'b' });
    const alvo = useGrana.getState().lancamentos[0].id;
    useGrana.getState().removerLancamento(alvo);
    expect(useGrana.getState().lancamentos.map((l) => l.descricao)).toEqual(['b']);
  });

  it('marcarContaPaga cria gasto com contaFixaId, valor e descrição da conta', () => {
    useGrana.getState().adicionarConta({ descricao: 'Aluguel', valor: 90000, diaVencimento: 10 });
    const conta = useGrana.getState().contas[0];
    useGrana.getState().marcarContaPaga(conta.id, '2026-12-08');
    expect(useGrana.getState().lancamentos[0]).toMatchObject({
      tipo: 'gasto', valor: 90000, data: '2026-12-08', descricao: 'Aluguel', contaFixaId: conta.id,
    });
  });

  it('removerConta não apaga os gastos já pagos daquela conta', () => {
    useGrana.getState().adicionarConta({ descricao: 'Luz', valor: 15000, diaVencimento: 5 });
    const conta = useGrana.getState().contas[0];
    useGrana.getState().marcarContaPaga(conta.id, '2026-12-08');
    useGrana.getState().removerConta(conta.id);
    expect(useGrana.getState().contas).toEqual([]);
    expect(useGrana.getState().lancamentos).toHaveLength(1);
  });

  it('persiste em localStorage["grana:v1"] e reidrata', async () => {
    useGrana.getState().definirSaldo(12345);
    const gravado = JSON.parse(localStorage.getItem('grana:v1')!);
    expect(gravado.state.ajuste.valor).toBe(12345);
    expect(gravado.version).toBe(1);

    useGrana.setState(VAZIO);
    localStorage.setItem('grana:v1', JSON.stringify(gravado));
    await useGrana.persist.rehydrate();
    expect(useGrana.getState().ajuste?.valor).toBe(12345);
  });

  it('restaurarLancamento devolve o mesmo lançamento (mesmo id e criadoEm)', () => {
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1890, data: '2026-12-08', descricao: 'Lanche' });
    const original = useGrana.getState().lancamentos[0];
    useGrana.getState().removerLancamento(original.id);
    useGrana.getState().restaurarLancamento(original);
    expect(useGrana.getState().lancamentos).toEqual([original]);
  });

  it('restaurarConta devolve a mesma conta e não duplica', () => {
    useGrana.getState().adicionarConta({ descricao: 'Celular', valor: 4999, diaVencimento: 12 });
    const conta = useGrana.getState().contas[0];
    useGrana.getState().removerConta(conta.id);
    useGrana.getState().restaurarConta(conta);
    useGrana.getState().restaurarConta(conta);
    expect(useGrana.getState().contas).toEqual([conta]);
  });
  it('carregarDemo preenche saldo, contas e lançamentos e liga o modo demo', () => {
    useGrana.getState().carregarDemo();
    const s = useGrana.getState();
    expect(s.demo).toBe(true);
    expect(s.ajuste).not.toBeNull();
    expect(s.contas.length).toBeGreaterThan(0);
    expect(s.lancamentos.length).toBeGreaterThan(10);
  });

  it('apagarTudo volta ao estado inicial e desliga o modo demo', () => {
    useGrana.getState().carregarDemo();
    useGrana.getState().apagarTudo();
    expect(useGrana.getState()).toMatchObject(VAZIO);
  });

  it('persiste o modo demo', () => {
    useGrana.getState().carregarDemo();
    expect(JSON.parse(localStorage.getItem('grana:v1')!).state.demo).toBe(true);
  });
  it('importarLancamentos depois do saldo: o histórico não sai do saldo de novo', () => {
    useGrana.getState().definirSaldo(150000);
    useGrana.getState().importarLancamentos([
      { tipo: 'gasto', valor: 40000, data: '2026-11-20', descricao: 'Mercado' },
      { tipo: 'entrada', valor: 100000, data: '2026-11-05', descricao: 'Salário' },
    ]);
    const { ajuste, lancamentos } = useGrana.getState();
    expect(lancamentos).toHaveLength(2);
    expect(saldoAtual(ajuste!, lancamentos)).toBe(150000);
  });

  it('adicionarConta já paga este mês: registra o pagamento sem tirar de novo do saldo', () => {
    useGrana.getState().definirSaldo(150000);
    useGrana.getState().adicionarConta({ descricao: 'Aluguel', valor: 90000, diaVencimento: 5 }, { pagaEm: '2026-12-05' });
    const { ajuste, contas, lancamentos } = useGrana.getState();
    expect(contasPendentes(contas, lancamentos, '2026-12-08')).toEqual([]);
    expect(saldoAtual(ajuste!, lancamentos)).toBe(150000);
    expect(lancamentos[0]).toMatchObject({ contaFixaId: contas[0].id, data: '2026-12-05', valor: 90000 });
  });
});
