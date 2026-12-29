import type { DataISO } from '@/lib/datas';

export type Estado = 'folgado' | 'no-limite' | 'apertado';

export interface Lancamento {
  id: string;
  tipo: 'gasto' | 'entrada';
  /** Centavos, sempre positivo; o tipo diz o sinal. */
  valor: number;
  data: DataISO;
  descricao: string;
  /** Instante ISO em que foi registrado; com a data, decide se já estava no saldo informado (saldo.ts). */
  criadoEm: string;
  /** Instante ISO em que a pessoa mudou a data pela última vez; sem ele, a data é a do registro. */
  dataMudouEm?: string;
  /** Presente quando o gasto é o pagamento de uma conta fixa. */
  contaFixaId?: string;
  /** Mês ('AAAA-MM') que este pagamento de conta fixa quita. Sem ele (pagamentos antigos), vale o mês da data. */
  mesConta?: string;
  /** Nunca mexe no saldo: CSV importado e o que a pessoa disse que já tinha saído dele. */
  foraDoSaldo?: true;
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
  /** Primeiro mês ('AAAA-MM') em que ela conta: cada mês não pago desde então é uma pendência. Sem ele, só o mês atual. */
  desde?: string;
}

/** Uma conta fixa num mês ainda não pago. */
export interface ContaPendente {
  conta: ContaFixa;
  /** 'AAAA-MM' */
  mes: string;
  venceEm: DataISO;
  /** É de um mês anterior ao de hoje. */
  atrasada: boolean;
}

/**
 * Meta de economia (Fase 5): a contribuição do mês funciona como uma conta fixa sem dia, pendente até ser
 * guardada (um gasto com `metaId`) ou pulada naquele mês.
 */
export interface Meta {
  id: string;
  nome: string;
  /** Centavos por mês, sempre positivo. */
  valorMensal: number;
  /** Quanto quer juntar no total, em centavos. Ausente = sem alvo. */
  alvo?: number;
  /** Meses ('AAAA-MM') em que a pessoa pulou a contribuição. */
  pulados?: string[];
}

export interface AjusteSaldo {
  valor: number;
  /** Instante ISO em que o saldo foi informado. */
  definidoEm: string;
}

export interface ResumoFolego {
  saldo: number;
  contasPendentes: number;
  /** Contribuições de metas ainda não guardadas nem puladas neste mês. */
  metasPendentes: number;
  /** Gastos agendados para este mês: saem do disponível, mas do saldo só no dia. */
  reservados: number;
  disponivel: number;
  diasRestantes: number;
  /**
   * Cota de hoje: floor((disponivel + gastoHoje) / diasRestantes), como se o dia começasse agora.
   * Só faz sentido com disponivel > 0.
   */
  cotaDoDia: number;
  /** Gastos variáveis de hoje, já fora do saldo. Os agendados antes de hoje não contam. */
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
