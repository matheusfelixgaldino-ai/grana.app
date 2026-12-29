import { calcularFolego } from '@/lib/folego/calculo';
import { diasRestantesNoMes, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import { parseValorBRL } from '@/lib/dinheiro';
import type { Estado, ResumoFolego } from '@/lib/folego/tipos';

/**
 * Lê os campos da conta da apresentação. O saldo é obrigatório; as contas podem ficar vazias (zero).
 * null = não dá para calcular (saldo vazio ou algum valor inválido).
 */
export function lerSimulacao(saldo: string, contas: string): { saldo: number; contas: number } | null {
  const s = parseValorBRL(saldo);
  if (s === null) return null;
  if (contas.trim() === '') return { saldo: s, contas: 0 };
  const c = parseValorBRL(contas);
  return c === null ? null : { saldo: s, contas: c };
}

/**
 * A mesma conta do Início (calcularFolego), para quem ainda não registrou nada: o saldo de hoje,
 * as contas que ainda vencem no mês e nenhum gasto. O resultado vai direto para o NumeroDoDia.
 */
export function simularDia(e: { saldo: number; contas: number; hoje: DataISO }): ResumoFolego {
  return calcularFolego({
    ajuste: { valor: e.saldo, definidoEm: new Date(`${e.hoje}T00:00:00`).toISOString() },
    contas: e.contas > 0 ? [{ id: 'simulacao', descricao: 'Contas do mês', valor: e.contas, diaVencimento: 31 }] : [],
    lancamentos: [],
    hoje: e.hoje,
  });
}

/** Cobertura de cada exemplo da régua: acima de 110%, exatamente 100% e abaixo de 90% (limiares em CONFIG_FOLEGO). */
const COBERTURA_EXEMPLO: Record<Estado, number> = { folgado: 1.3, 'no-limite': 1, apertado: 0.8 };

/**
 * Os exemplos são de um dia fixo, 12 de dezembro, com 20 dias até 31/12 contando hoje: a data mostrada
 * na régua e os dias do texto do leitor de tela batem, e nada depende do dia de quem lê.
 */
export const HOJE_EXEMPLO: DataISO = '2026-12-12';
export const FIM_EXEMPLO: DataISO = ultimoDiaDoMes(HOJE_EXEMPLO);
export const DIAS_EXEMPLO = diasRestantesNoMes(HOJE_EXEMPLO);

/**
 * Resumo ilustrativo para mostrar a régua num estado. Só os campos que a régua lê fazem sentido;
 * os valores em reais são fictícios e não aparecem na tela.
 */
export function resumoExemplo(estado: Estado): ResumoFolego {
  const diasRestantes = DIAS_EXEMPLO;
  const ritmo = 5_000;
  const diasCobertos = diasRestantes * COBERTURA_EXEMPLO[estado];
  const disponivel = Math.round(diasCobertos * ritmo);
  const cota = Math.floor(disponivel / diasRestantes);
  return {
    saldo: disponivel,
    contasPendentes: 0,
    metasPendentes: 0,
    reservados: 0,
    disponivel,
    diasRestantes,
    cotaDoDia: cota,
    gastoHoje: 0,
    restanteHoje: cota,
    ritmoDiario: ritmo,
    diasDeDados: 30,
    estimativa: false,
    diasCobertos,
    cobertura: diasCobertos / diasRestantes,
    estado,
    diasSobra: Math.max(0, Math.floor(diasCobertos - diasRestantes)),
    diasFaltando: Math.max(0, Math.ceil(diasRestantes - diasCobertos)),
  };
}
