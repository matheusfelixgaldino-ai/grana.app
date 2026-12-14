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
  /**
   * Importa histórico (CSV). Se já há saldo informado, os lançamentos entram como anteriores a ele:
   * alimentam o ritmo, mas não saem do saldo de novo.
   */
  importarLancamentos(ls: NovoLancamentoStore[]): void;
  removerLancamento(id: string): void;
  /** Desfaz uma remoção: devolve o lançamento como era (mesmo id e criadoEm). */
  restaurarLancamento(l: Lancamento): void;
  /** `pagaEm`: a conta já foi paga este mês, antes do saldo informado (não sai do saldo de novo). */
  adicionarConta(c: Omit<ContaFixa, 'id'>, opcoes?: { pagaEm?: DataISO }): void;
  removerConta(id: string): void;
  restaurarConta(c: ContaFixa): void;
  marcarContaPaga(contaId: string, hoje: DataISO): void;
  carregarDemo(): void;
  /** Apaga tudo do aparelho e volta à primeira tela. */
  apagarTudo(): void;
}

const agora = () => new Date().toISOString();
const novo = (l: NovoLancamentoStore, criadoEm = agora()): Lancamento => ({ ...l, id: crypto.randomUUID(), criadoEm });
/** Instante logo antes do saldo informado: o que já estava refletido no valor digitado. */
const antesDoAjuste = (ajuste: AjusteSaldo | null) =>
  ajuste ? new Date(Date.parse(ajuste.definidoEm) - 1).toISOString() : agora();

/** Falha ao ler o armazenamento do navegador (JSON corrompido). Bloqueio total aparece como `persist` ausente. */
let falhaLeitura = false;
const ouvintesFalha = new Set<() => void>();
export const leituraFalhou = () => falhaLeitura;
export function ouvirFalhaLeitura(avisar: () => void) {
  ouvintesFalha.add(avisar);
  return () => ouvintesFalha.delete(avisar);
}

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
      adicionarLancamentos: (ls) => set((s) => ({ lancamentos: [...s.lancamentos, ...ls.map((l) => novo(l))] })),
      importarLancamentos: (ls) =>
        set((s) => {
          const criadoEm = antesDoAjuste(s.ajuste);
          return { lancamentos: [...s.lancamentos, ...ls.map((l) => novo(l, criadoEm))] };
        }),
      removerLancamento: (id) => set((s) => ({ lancamentos: s.lancamentos.filter((l) => l.id !== id) })),
      restaurarLancamento: (l) =>
        set((s) => (s.lancamentos.some((x) => x.id === l.id) ? s : { lancamentos: [...s.lancamentos, l] })),
      adicionarConta: (c, opcoes) =>
        set((s) => {
          const conta = { ...c, id: crypto.randomUUID() };
          const pagamento = opcoes?.pagaEm
            ? [novo({ tipo: 'gasto', valor: c.valor, data: opcoes.pagaEm, descricao: c.descricao, contaFixaId: conta.id }, antesDoAjuste(s.ajuste))]
            : [];
          return { contas: [...s.contas, conta], lancamentos: [...s.lancamentos, ...pagamento] };
        }),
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
      onRehydrateStorage: () => (_estado, erro) => {
        falhaLeitura = Boolean(erro);
        ouvintesFalha.forEach((avisar) => avisar());
      },
    },
  ),
);
