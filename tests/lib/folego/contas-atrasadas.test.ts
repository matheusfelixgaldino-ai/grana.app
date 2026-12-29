import { describe, expect, it } from 'vitest';
import { calcularFolego, contasPendentes } from '@/lib/folego/calculo';
import type { ContaFixa, Lancamento } from '@/lib/folego/tipos';

/** O exemplo do aluguel: R$ 1.000,00 em 28/12 e R$ 600,00 que vencem no dia 30, sem pagar. */
const ajuste = { valor: 100000, definidoEm: '2026-12-28T10:00:00-03:00' };
const aluguel: ContaFixa = { id: 'aluguel', descricao: 'Aluguel', valor: 60000, diaVencimento: 30, desde: '2026-12' };
const pagamento = (data: string, extra: Partial<Lancamento> = {}): Lancamento => ({
  id: `p-${data}`, tipo: 'gasto', valor: 60000, data, descricao: 'Aluguel', criadoEm: `${data}T12:00:00-03:00`, contaFixaId: 'aluguel', ...extra,
});
const folego = (hoje: string, lancamentos: Lancamento[] = [], contas = [aluguel]) => calcularFolego({ ajuste, contas, lancamentos, hoje });
const linhas = (hoje: string, contas: ContaFixa[], lancamentos: Lancamento[] = []) =>
  contasPendentes(contas, lancamentos, hoje).map((p) => [p.conta.id, p.mes, p.venceEm, p.atrasada]);

describe('conta não paga na virada do mês', () => {
  it('31/12: R$ 400,00 por dia', () => {
    expect(folego('2026-12-31')).toMatchObject({ disponivel: 40000, cotaDoDia: 40000 });
  });

  it('01/01: há dois aluguéis a pagar, e faltam R$ 200,00', () => {
    expect(folego('2027-01-01')).toMatchObject({ contasPendentes: 120000, disponivel: -20000 });
  });

  it('pagar em 02/01 a conta de dezembro deixa a de janeiro pendente, e continuam faltando R$ 200,00', () => {
    const pago = [pagamento('2027-01-02', { mesConta: '2026-12' })];
    expect(linhas('2027-01-02', [aluguel], pago)).toEqual([['aluguel', '2027-01', '2027-01-30', false]]);
    expect(folego('2027-01-02', pago)).toMatchObject({ saldo: 40000, disponivel: -20000 });
  });

  it('pagamento antigo, sem mesConta: vale o mês da data', () => {
    expect(linhas('2027-01-02', [aluguel], [pagamento('2026-12-30')]).map((l) => l[1])).toEqual(['2027-01']);
    expect(linhas('2027-01-02', [aluguel], [pagamento('2027-01-02')]).map((l) => l[1])).toEqual(['2026-12']);
  });

  it('dois meses sem pagar: um atraso por mês, do mais antigo ao mais novo, antes das contas do mês', () => {
    const luz: ContaFixa = { id: 'luz', descricao: 'Luz', valor: 100, diaVencimento: 5, desde: '2027-01' };
    expect(linhas('2027-02-03', [luz, aluguel])).toEqual([
      ['aluguel', '2026-12', '2026-12-30', true],
      ['luz', '2027-01', '2027-01-05', true],
      ['aluguel', '2027-01', '2027-01-30', true],
      ['luz', '2027-02', '2027-02-05', false],
      ['aluguel', '2027-02', '2027-02-28', false],
    ]);
  });

  it('dia 31 vira o último dia do mês mais curto, também em ano bissexto', () => {
    const conta = { ...aluguel, diaVencimento: 31, desde: '2027-02' };
    expect(linhas('2027-04-01', [conta]).map((l) => l[2])).toEqual(['2027-02-28', '2027-03-31', '2027-04-30']);
    expect(linhas('2028-02-10', [{ ...conta, desde: '2028-02' }])[0][2]).toBe('2028-02-29');
  });

  it('sem `desde`, vale só o mês atual', () => {
    const semDesde: ContaFixa = { ...aluguel, desde: undefined };
    expect(linhas('2027-01-01', [semDesde]).map((l) => l[1])).toEqual(['2027-01']);
  });
});
