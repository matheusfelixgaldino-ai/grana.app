'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { hojeLocal, type DataISO } from '@/lib/datas';
import { gerarDemo } from './demo';
import type { AjusteSaldo, ContaFixa, Lancamento } from '@/lib/folego/tipos';

export type NovoLancamentoStore = Omit<Lancamento, 'id' | 'criadoEm'>;

interface EstadoGrana {
  ajuste: AjusteSaldo | null;
  contas: ContaFixa[];
  lancamentos: Lancamento[];
  /** Dados de exemplo carregados ("ver com dados de exemplo"). */
  demo: boolean;
  definirSaldo(valor: number): void;
  adicionarLancamento(l: NovoLancamentoStore): void;
  adicionarLancamentos(ls: NovoLancamentoStore[]): void;
  removerLancamento(id: string): void;
  /** Desfaz uma remoção: devolve o lançamento como era (mesmo id e criadoEm). */
  restaurarLancamento(l: Lancamento): void;
  adicionarConta(c: Omit<ContaFixa, 'id'>): void;
  removerConta(id: string): void;
  restaurarConta(c: ContaFixa): void;
  marcarContaPaga(contaId: string, hoje: DataISO): void;
  carregarDemo(): void;
  /** Apaga tudo do aparelho e volta à primeira tela. */
  apagarTudo(): void;
}

const agora = () => new Date().toISOString();
const novo = (l: NovoLancamentoStore): Lancamento => ({ ...l, id: crypto.randomUUID(), criadoEm: agora() });

/** Dados do usuário, só no aparelho (PRODUCT.md › Product Principles 5). */
export const useGrana = create<EstadoGrana>()(
  persist(
    (set, get) => ({
      ajuste: null,
      contas: [],
      lancamentos: [],
      demo: false,
      definirSaldo: (valor) => set({ ajuste: { valor, definidoEm: agora() } }),
      adicionarLancamento: (l) => set((s) => ({ lancamentos: [...s.lancamentos, novo(l)] })),
      adicionarLancamentos: (ls) => set((s) => ({ lancamentos: [...s.lancamentos, ...ls.map(novo)] })),
      removerLancamento: (id) => set((s) => ({ lancamentos: s.lancamentos.filter((l) => l.id !== id) })),
      restaurarLancamento: (l) =>
        set((s) => (s.lancamentos.some((x) => x.id === l.id) ? s : { lancamentos: [...s.lancamentos, l] })),
      adicionarConta: (c) => set((s) => ({ contas: [...s.contas, { ...c, id: crypto.randomUUID() }] })),
      removerConta: (id) => set((s) => ({ contas: s.contas.filter((c) => c.id !== id) })),
      restaurarConta: (c) => set((s) => (s.contas.some((x) => x.id === c.id) ? s : { contas: [...s.contas, c] })),
      marcarContaPaga: (contaId, hoje) => {
        const conta = get().contas.find((c) => c.id === contaId);
        if (!conta) return;
        get().adicionarLancamento({
          tipo: 'gasto',
          valor: conta.valor,
          data: hoje,
          descricao: conta.descricao,
          contaFixaId: conta.id,
        });
      },
      carregarDemo: () => set({ ...gerarDemo(hojeLocal(), new Date()), demo: true }),
      apagarTudo: () => set({ ajuste: null, contas: [], lancamentos: [], demo: false }),
    }),
    {
      name: 'grana:v1',
      version: 1,
      partialize: ({ ajuste, contas, lancamentos, demo }) => ({ ajuste, contas, lancamentos, demo }),
    },
  ),
);
