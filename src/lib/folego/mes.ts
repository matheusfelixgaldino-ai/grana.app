import { diasEntre, hojeLocal, mesDe, somarDias, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import { ehGastoVariavel } from '@/lib/categorias/regras';
import type { AjusteSaldo, Lancamento, ResumoFolego } from './tipos';

/** O mês dia a dia, para o painel do Início (DESIGN.md › Gráficos). Só lê o que calcularFolego já decidiu. */
export interface DiaDoMes {
  data: DataISO;
  /** 1–31 */
  dia: number;
  /** Centavos gastos no dia a dia, sem conta fixa nem meta. */
  gasto: number;
  /** Centavos no fim do dia; pode ser negativo. */
  saldo: number;
}

const numeroDoDia = (data: DataISO) => Number(data.slice(8, 10));

/** Dia do saldo informado ou do lançamento mais antigo, o que vier primeiro: a mesma regra de diasDeDados, sem a janela. */
export function primeiroDiaComDados(ajuste: AjusteSaldo, lancamentos: Lancamento[], hoje: DataISO): DataISO {
  let inicio = hojeLocal(new Date(ajuste.definidoEm));
  for (const l of lancamentos) if (l.data < inicio) inicio = l.data;
  return inicio < hoje ? inicio : hoje;
}

/** Lançamentos do mês de `hoje`, até hoje. */
export function lancamentosDoMes(lancamentos: Lancamento[], hoje: DataISO): Lancamento[] {
  return lancamentos.filter((l) => l.data <= hoje && mesDe(l.data) === mesDe(hoje));
}

/**
 * Do dia 1, ou do primeiro dia com dados, até hoje. O saldo de hoje é `saldo` (o de calcularFolego); o de cada
 * dia anterior desfaz o que tem data posterior a ele, inclusive contas fixas e metas, se esse saldo já o conta:
 * o registrado depois do saldo informado (saiu dele) ou com data até o dia em que ele foi informado (já vinha
 * nele). Um gasto futuro registrado antes do saldo não está em dia nenhum.
 */
export function diasDoMes(e: { ajuste: AjusteSaldo; lancamentos: Lancamento[]; hoje: DataISO; saldo: number }): DiaDoMes[] {
  const primeiro = primeiroDiaComDados(e.ajuste, e.lancamentos, e.hoje);
  const diaUm = `${mesDe(e.hoje)}-01`;
  const inicio = primeiro > diaUm ? primeiro : diaUm;
  const definidoEm = Date.parse(e.ajuste.definidoEm);
  const diaInformado = hojeLocal(new Date(definidoEm));
  const noSaldo = new Set(e.lancamentos.filter((l) => Date.parse(l.criadoEm) > definidoEm || l.data <= diaInformado));
  return Array.from({ length: diasEntre(inicio, e.hoje) + 1 }, (_, i) => {
    const data = somarDias(inicio, i);
    let gasto = 0;
    let saldo = e.saldo;
    for (const l of e.lancamentos) {
      if (l.data === data && ehGastoVariavel(l)) gasto += l.valor;
      if (data < e.hoje && l.data > data && noSaldo.has(l)) saldo += l.tipo === 'gasto' ? l.valor : -l.valor;
    }
    return { data, dia: numeroDoDia(data), gasto, saldo };
  });
}

export interface Previsao {
  /** Onde a reta termina, em dias desde o começo do mês: 17,5 é o meio do dia 18; o número de dias do mês é o fim dele. */
  posicao: number;
  /** Centavos no fim da reta: zero quando o dinheiro acaba antes do fim do mês. */
  valor: number;
}

/** Fim da reta que sai do saldo de hoje, com os números da régua, para as duas nunca se contradizerem. null = sem previsão. */
export function previsaoDoMes(r: ResumoFolego, hoje: DataISO): Previsao | null {
  const dia = numeroDoDia(hoje);
  if (r.diasCobertos === null || r.disponivel <= 0 || r.diasRestantes <= 1) return null;
  if (r.diasCobertos >= r.diasRestantes) {
    return { posicao: numeroDoDia(ultimoDiaDoMes(hoje)), valor: r.disponivel - r.ritmoDiario * r.diasRestantes };
  }
  const posicao = dia - 1 + r.diasCobertos;
  return posicao > dia ? { posicao, valor: 0 } : null;
}

/** Nomes dos lançamentos de um dia, na ordem em que foram registrados: até 2, e quantos ficaram de fora. */
export function nomesDoDia(lancamentos: Lancamento[], data: DataISO, limite = 2): { nomes: string[]; mais: number } {
  const doDia = lancamentos.filter((l) => l.data === data).sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
  const marca = (l: Lancamento) => (l.tipo === 'entrada' ? ' (entrada)' : l.contaFixaId ? ' (conta fixa)' : l.metaId ? ' (meta)' : '');
  return { nomes: doDia.slice(0, limite).map((l) => l.descricao + marca(l)), mais: Math.max(0, doDia.length - limite) };
}
