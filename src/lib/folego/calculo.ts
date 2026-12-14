import { diasEntre, diasRestantesNoMes, hojeLocal, mesDe, somarDias, type DataISO } from '@/lib/datas';
import { CONFIG_FOLEGO, type ConfigFolego } from './config';
import type { AjusteSaldo, ContaFixa, Estado, Lancamento, ResumoFolego } from './tipos';

/** Saldo informado + entradas − gastos registrados depois dele. */
export function saldoAtual(ajuste: AjusteSaldo, lancamentos: Lancamento[]): number {
  const desde = Date.parse(ajuste.definidoEm);
  return lancamentos
    .filter((l) => Date.parse(l.criadoEm) > desde)
    .reduce((s, l) => s + (l.tipo === 'entrada' ? l.valor : -l.valor), ajuste.valor);
}

/** Contas fixas sem pagamento registrado no mês de `hoje`, vencidas ou não. */
export function contasPendentes(contas: ContaFixa[], lancamentos: Lancamento[], hoje: DataISO): ContaFixa[] {
  const mes = mesDe(hoje);
  const pagas = new Set(
    lancamentos.filter((l) => l.tipo === 'gasto' && l.contaFixaId && mesDe(l.data) === mes).map((l) => l.contaFixaId),
  );
  return contas.filter((c) => !pagas.has(c.id));
}

/**
 * Quantos dias de dados existem, contando hoje: desde o saldo informado ou o lançamento mais antigo,
 * o que vier primeiro, limitado a 1…janela. Quem começou há 3 dias tem 3 dias de dados.
 */
export function diasDeDados(
  ajuste: AjusteSaldo,
  lancamentos: Lancamento[],
  hoje: DataISO,
  janelaDias: number = CONFIG_FOLEGO.janelaRitmoDias,
): number {
  let inicio = hojeLocal(new Date(ajuste.definidoEm));
  for (const l of lancamentos) if (l.data < inicio) inicio = l.data;
  return Math.min(janelaDias, Math.max(1, diasEntre(inicio, hoje) + 1));
}

/**
 * Gastos variáveis (sem conta fixa) na janela que termina hoje, divididos pelos dias com dados
 * (no máximo a janela). Dividir sempre por 30 faria quem começou ontem parecer folgado.
 */
export function ritmoDiario(
  lancamentos: Lancamento[],
  hoje: DataISO,
  janelaDias: number = CONFIG_FOLEGO.janelaRitmoDias,
  dias: number = janelaDias,
): number {
  const inicio = somarDias(hoje, -(janelaDias - 1));
  const total = lancamentos
    .filter((l) => l.tipo === 'gasto' && !l.contaFixaId && l.data >= inicio && l.data <= hoje)
    .reduce((s, l) => s + l.valor, 0);
  return total / dias;
}

/**
 * Gastos variáveis com data de hoje. Todos já saíram do saldo: os registrados depois do ajuste
 * foram descontados dele, e os anteriores já estavam fora do valor informado.
 */
export function gastoDeHoje(lancamentos: Lancamento[], hoje: DataISO): number {
  return lancamentos
    .filter((l) => l.tipo === 'gasto' && !l.contaFixaId && l.data === hoje)
    .reduce((s, l) => s + l.valor, 0);
}

export function estadoFolego(cobertura: number, config: ConfigFolego = CONFIG_FOLEGO): Estado {
  if (cobertura >= config.limiarFolgado) return 'folgado';
  if (cobertura >= config.limiarNoLimite) return 'no-limite';
  return 'apertado';
}

export function calcularFolego(
  e: { ajuste: AjusteSaldo; contas: ContaFixa[]; lancamentos: Lancamento[]; hoje: DataISO },
  config: ConfigFolego = CONFIG_FOLEGO,
): ResumoFolego {
  const saldo = saldoAtual(e.ajuste, e.lancamentos);
  const pendentes = contasPendentes(e.contas, e.lancamentos, e.hoje).reduce((s, c) => s + c.valor, 0);
  const disponivel = saldo - pendentes;
  const diasRestantes = diasRestantesNoMes(e.hoje);
  const dias = diasDeDados(e.ajuste, e.lancamentos, e.hoje, config.janelaRitmoDias);
  const ritmo = ritmoDiario(e.lancamentos, e.hoje, config.janelaRitmoDias, dias);

  let diasCobertos: number | null;
  if (disponivel <= 0) diasCobertos = 0;
  else if (ritmo === 0) diasCobertos = null;
  else diasCobertos = disponivel / ritmo;

  const cobertura = diasCobertos === null ? null : diasCobertos / diasRestantes;
  const gastoHoje = gastoDeHoje(e.lancamentos, e.hoje);
  const cotaDoDia = Math.floor((disponivel + gastoHoje) / diasRestantes);

  return {
    saldo,
    contasPendentes: pendentes,
    disponivel,
    diasRestantes,
    cotaDoDia,
    gastoHoje,
    restanteHoje: cotaDoDia - gastoHoje,
    ritmoDiario: ritmo,
    diasDeDados: dias,
    estimativa: dias <= config.diasEstimativa,
    diasCobertos,
    cobertura,
    estado: cobertura === null ? null : estadoFolego(cobertura, config),
    diasSobra: diasCobertos === null ? 0 : Math.max(0, Math.floor(diasCobertos - diasRestantes)),
    diasFaltando: diasCobertos === null ? 0 : Math.max(0, Math.ceil(diasRestantes - diasCobertos)),
  };
}
