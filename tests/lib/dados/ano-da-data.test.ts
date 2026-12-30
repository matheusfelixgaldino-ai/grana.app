import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lerCopia, montarCopia } from '@/lib/dados/copia';
import { useGrana } from '@/lib/dados/store';
import { dataAceita } from '@/lib/datas';
import { congelarHoje, semear } from '../../helpers/dados';
import { gasto } from '../../helpers/outra-aba';

const s = () => useGrana.getState();
const RECUSADAS = ['20266-12-15', '1999-12-31', '2101-01-01', '0026-12-15', '2026-02-31', ''];
const ACEITAS = ['2000-01-01', '2024-02-29', '2100-12-31'];

beforeEach(() => {
  congelarHoje();
  semear();
});
afterEach(() => void vi.useRealTimers());

describe('ano de 2000 a 2100, em data que existe', () => {
  it.each(RECUSADAS)('"%s" é recusada: nem registrar nem editar mudam os dados', (data) => {
    expect(dataAceita(data)).toBe(false);
    s().adicionarLancamento({ tipo: 'gasto', valor: 100, data, descricao: 'x' });
    expect(s().lancamentos).toEqual([]);
    semear({ lancamentos: [gasto('a')] });
    s().editarLancamento('a', { data, valor: 999 });
    expect(s().lancamentos).toEqual([gasto('a')]);
  });

  it.each(ACEITAS)('%s é aceita', (data) => {
    expect(dataAceita(data)).toBe(true);
    s().adicionarLancamento({ tipo: 'gasto', valor: 100, data, descricao: 'x' });
    expect(s().lancamentos).toMatchObject([{ data }]);
    s().editarLancamento(s().lancamentos[0].id, { data: '2026-12-01' });
    s().editarLancamento(s().lancamentos[0].id, { data });
    expect(s().lancamentos).toMatchObject([{ data }]);
  });
});

it('data inválida já salva num pagamento antigo: ao corrigir, o mês da conta vem da data nova', () => {
  semear({ lancamentos: [gasto('a', 'Luz', { data: '20250-12-15', contaFixaId: 'luz' })] });
  s().editarLancamento('a', { data: '2026-11-30' });
  expect(s().lancamentos).toMatchObject([{ data: '2026-11-30', mesConta: '2026-11' }]);
});

describe('lerCopia aponta o lançamento com a data errada', () => {
  it('ano com 5 dígitos: o motivo traz a data inteira, e o lançamento vem junto', () => {
    const ruim = gasto('a', 'Feira', { data: '20266-12-15' });
    semear({ lancamentos: [gasto('b'), ruim] });
    expect(lerCopia(montarCopia(s(), new Date()))).toEqual({ ok: false, motivo: 'Esta cópia tem uma data que não existe (15/12/20266).', dataErradaEm: ruim });
  });

  it('data de outra coisa: só o motivo', () => {
    semear({ ajuste: { valor: 1, definidoEm: '20266-12-15T10:00:00Z' } });
    const r = lerCopia(montarCopia(s(), new Date()));
    expect(r).toMatchObject({ ok: false });
    expect(r).not.toHaveProperty('dataErradaEm');
  });
});
