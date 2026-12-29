import { vi } from 'vitest';
import { useGrana } from '@/lib/dados/store';
import { somarDias } from '@/lib/datas';
import type { AjusteSaldo, ContaFixa, Lancamento, Meta } from '@/lib/folego/tipos';
import { CATEGORIAS_INICIAIS, type Categoria } from '@/lib/categorias/catalogo';

export const HOJE = '2026-12-08';

export const AJUSTE: AjusteSaldo = { valor: 300000, definidoEm: '2026-12-01T10:00:00-03:00' };
export const ALUGUEL: ContaFixa = { id: 'aluguel', descricao: 'Aluguel', valor: 90000, diaVencimento: 10 };

/** n gastos que somam `total`, espalhados pela janela de 30 dias (hoje … 29 dias atrás), importados de um CSV hoje: não mexem no saldo. */
export function gastos(total: number, n: number): Lancamento[] {
  const atras = (i: number) => (n === 1 ? 0 : Math.round((i * 29) / (n - 1)));
  return Array.from({ length: n }, (_, i) => ({
    id: `g${i}`,
    tipo: 'gasto' as const,
    valor: total / n,
    data: somarDias(HOJE, -atras(i)),
    descricao: `Gasto ${i}`,
    criadoEm: `${HOJE}T09:00:00-03:00`,
    foraDoSaldo: true as const,
  }));
}

export function semear(
  estado: Partial<{ ajuste: AjusteSaldo | null; contas: ContaFixa[]; metas: Meta[]; lancamentos: Lancamento[]; categorias: Categoria[] }> = {},
) {
  useGrana.setState({ ajuste: null, contas: [], metas: [], lancamentos: [], categorias: CATEGORIAS_INICIAIS, ...estado });
}

/** Congela só o relógio (Date) em 08/12/2026 12:00 de Brasília; timers reais para o user-event. */
export function congelarHoje() {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-08T12:00:00-03:00') });
}
