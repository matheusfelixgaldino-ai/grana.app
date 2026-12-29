import type { ResumoFolego } from '@/lib/folego/tipos';

/** ResumoFolego de 08/12 (24 dias restantes) com os campos que o teste sobrescrever. */
export function resumo(parcial: Partial<ResumoFolego> = {}): ResumoFolego {
  return {
    saldo: 300000,
    contasPendentes: 90000,
    metasPendentes: 0,
    reservados: 0,
    disponivel: 210000,
    diasRestantes: 24,
    cotaDoDia: 8750,
    gastoHoje: 0,
    diasDeDados: 30,
    estimativa: false,
    restanteHoje: 8750,
    ritmoDiario: 8000,
    diasCobertos: 26.25,
    cobertura: 26.25 / 24,
    estado: 'no-limite',
    diasSobra: 2,
    diasFaltando: 0,
    ...parcial,
  };
}

export const APERTADO = resumo({ ritmoDiario: 10000, diasCobertos: 21, cobertura: 0.875, estado: 'apertado', diasSobra: 0, diasFaltando: 3 });
export const FOLGADO = resumo({ ritmoDiario: 7000, diasCobertos: 30, cobertura: 1.25, estado: 'folgado', diasSobra: 6, diasFaltando: 0 });
export const NO_LIMITE = resumo();
