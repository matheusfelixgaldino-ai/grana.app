import { describe, expect, it } from 'vitest';
import { descricaoGuardar, guardadaNoMes, metasPendentes, puladaNoMes, totalGuardado } from '@/lib/metas/calculo';
import type { Lancamento, Meta } from '@/lib/folego/tipos';

const viagem: Meta = { id: 'viagem', nome: 'Viagem', valorMensal: 10000, alvo: 300000 };
const reserva: Meta = { id: 'reserva', nome: 'Reserva', valorMensal: 5000 };
let n = 0;
const guardado = (metaId: string, data: string, valor = 10000): Lancamento => ({
  id: `g${n++}`, tipo: 'gasto', valor, data, descricao: 'Guardar', criadoEm: '2026-11-01T00:00:00-03:00', metaId,
});

describe('metas', () => {
  it('sem guardado no mês, a meta é pendente o mês todo (não tem dia)', () => {
    expect(metasPendentes([viagem, reserva], [], '2026-12-01')).toEqual([viagem, reserva]);
    expect(metasPendentes([viagem, reserva], [], '2026-12-31')).toEqual([viagem, reserva]);
  });

  it('guardar no mês tira do pendente; no mês seguinte ela volta', () => {
    const ls = [guardado('viagem', '2026-12-03')];
    expect(metasPendentes([viagem, reserva], ls, '2026-12-08')).toEqual([reserva]);
    expect(guardadaNoMes(viagem, ls, '2026-12-08')).toBe(true);
    expect(metasPendentes([viagem, reserva], ls, '2027-01-02')).toEqual([viagem, reserva]);
  });

  it('pular o mês tira do pendente só naquele mês', () => {
    const pulada = { ...viagem, pulados: ['2026-12'] };
    expect(puladaNoMes(pulada, '2026-12-20')).toBe(true);
    expect(metasPendentes([pulada], [], '2026-12-20')).toEqual([]);
    expect(metasPendentes([pulada], [], '2027-01-01')).toEqual([pulada]);
  });

  it('um gasto qualquer ou um guardado de outra meta não contam', () => {
    const ls: Lancamento[] = [guardado('reserva', '2026-12-03'), { ...guardado('x', '2026-12-03'), metaId: undefined }];
    expect(metasPendentes([viagem], ls, '2026-12-08')).toEqual([viagem]);
  });

  it('total guardado soma todos os meses, só da meta', () => {
    const ls = [guardado('viagem', '2026-10-03'), guardado('viagem', '2026-11-03', 12000), guardado('reserva', '2026-11-03')];
    expect(totalGuardado('viagem', ls)).toBe(22000);
    expect(totalGuardado('nenhuma', ls)).toBe(0);
  });

  it('descrição do guardado', () => {
    expect(descricaoGuardar('Viagem')).toBe('Guardar para Viagem');
  });
});
