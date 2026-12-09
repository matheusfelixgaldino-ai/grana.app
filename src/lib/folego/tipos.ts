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
  /** floor(disponivel / diasRestantes); só faz sentido com disponivel > 0. */
  reaisPorDia: number;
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
