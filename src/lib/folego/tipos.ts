import type { DataISO } from '@/lib/datas';

export type Estado = 'folgado' | 'no-limite' | 'apertado';

export interface Lancamento {
  id: string;
  tipo: 'gasto' | 'entrada';
  /** Centavos, sempre positivo; o tipo diz o sinal. */
  valor: number;
  data: DataISO;
  descricao: string;
  /** Instante ISO em que foi registrado; decide se entra no saldo. */
  criadoEm: string;
  /** Presente quando o gasto é o pagamento de uma conta fixa. */
  contaFixaId?: string;
  /** Presente quando o gasto é o valor guardado para uma meta de economia (Fase 5). */
  metaId?: string;
  /** Só em gastos. Sem ela, ou com uma categoria excluída, o gasto conta como "Outros". */
  categoriaId?: string;
}

export interface ContaFixa {
  id: string;
  descricao: string;
  valor: number;
  /** 1–31 */
  diaVencimento: number;
}

export interface AjusteSaldo {
  valor: number;
  /** Instante ISO em que o saldo foi informado. */
  definidoEm: string;
}

export interface ResumoFolego {
  saldo: number;
  contasPendentes: number;
  disponivel: number;
  diasRestantes: number;
  /**
   * Cota de hoje: floor((disponivel + gastoHoje) / diasRestantes), como se o dia começasse agora.
   * Só faz sentido com disponivel > 0.
   */
  cotaDoDia: number;
  /** Gastos variáveis de hoje já descontados do saldo (registrados depois do ajuste). */
  gastoHoje: number;
  /** Dias com dados usados no ritmo (1…janela). */
  diasDeDados: number;
  /** Poucos dias de dados (≤ CONFIG_FOLEGO.diasEstimativa): o ritmo é estimativa. */
  estimativa: boolean;
  /** cotaDoDia − gastoHoje; negativo quando passou da cota. É o número principal da tela. */
  restanteHoje: number;
  /** Centavos por dia; pode ter fração. */
  ritmoDiario: number;
  /** null quando não há gastos na janela e há dinheiro disponível. */
  diasCobertos: number | null;
  cobertura: number | null;
  /** null = sem histórico para medir o ritmo. */
  estado: Estado | null;
  diasSobra: number;
  diasFaltando: number;
}
