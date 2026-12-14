import { describe, expect, it } from 'vitest';
import { gerarDemo } from '@/lib/dados/demo';
import { calcularFolego } from '@/lib/folego/calculo';

const AGORA = '2026-12-08T12:00:00-03:00';

describe('gerarDemo', () => {
  it.each([
    ['2026-12-01', '2026-12-01T09:00:00-03:00'],
    ['2026-12-08', AGORA],
    ['2026-12-19', '2026-12-19T20:00:00-03:00'],
    ['2026-12-31', '2026-12-31T08:00:00-03:00'],
    ['2027-02-14', '2027-02-14T12:00:00-03:00'],
  ])('fica "no limite", perto de 95%% de cobertura, em %s', (hoje, agora) => {
    const r = calcularFolego({ ...gerarDemo(hoje, new Date(agora)), hoje });
    expect(r.estado).toBe('no-limite');
    expect(r.cobertura).toBeGreaterThan(0.94);
    expect(r.cobertura).toBeLessThan(0.96);
  });

  it('já tem gastos de hoje descontados da cota', () => {
    const r = calcularFolego({ ...gerarDemo('2026-12-08', new Date(AGORA)), hoje: '2026-12-08' });
    expect(r.gastoHoje).toBeGreaterThan(0);
    expect(r.restanteHoje).toBeLessThan(r.cotaDoDia);
    expect(r.restanteHoje).toBeGreaterThan(0);
  });

  it('usa valores variados e realistas para o público jovem', () => {
    const { lancamentos, contas } = gerarDemo('2026-12-08', new Date(AGORA));
    const tem = (descricao: string, valor: number) =>
      lancamentos.some((l) => l.descricao === descricao && l.valor === valor);
    expect(tem('Lanche', 1890)).toBe(true);
    expect(tem('Ônibus', 440)).toBe(true);
    expect(tem('Mercado', 8735)).toBe(true);
    expect(lancamentos.some((l) => l.tipo === 'entrada')).toBe(true);
    expect(new Set(lancamentos.map((l) => l.valor)).size).toBeGreaterThan(10);
    expect(contas.map((c) => c.descricao)).toEqual(expect.arrayContaining(['Celular', 'Academia', 'Streaming']));
  });

  it('marca como pagas as contas que já venceram no mês', () => {
    const { lancamentos, contas } = gerarDemo('2026-12-19', new Date('2026-12-19T20:00:00-03:00'));
    const celular = contas.find((c) => c.descricao === 'Celular')!;
    const academia = contas.find((c) => c.descricao === 'Academia')!;
    expect(lancamentos.some((l) => l.contaFixaId === celular.id && l.data === '2026-12-12')).toBe(true);
    expect(lancamentos.some((l) => l.contaFixaId === academia.id)).toBe(false);
  });

  it('é determinístico', () => {
    const a = gerarDemo('2026-12-08', new Date(AGORA));
    const b = gerarDemo('2026-12-08', new Date(AGORA));
    expect(a).toEqual(b);
  });
});
