import { hojeLocal, mesDe, type DataISO } from '@/lib/datas';
import type { AjusteSaldo, Lancamento } from './tipos';

/**
 * Quando um lançamento mexe no saldo (PRODUCT.md › Lançamento com data futura). É a única regra: o saldo, o que
 * fica reservado e o gráfico do mês leem daqui, para nunca se contradizerem.
 * - 'informado': já estava no valor que a pessoa digitou.
 * - 'na-data': muda o saldo quando a data dele chega (na hora, se ela já passou).
 * - 'nunca': não muda o saldo em dia nenhum (`foraDoSaldo`).
 */
export type EfeitoNoSaldo = 'informado' | 'na-data' | 'nunca';

/**
 * "Já tinha saído do saldo" numa conta atrasada: a data é a do toque, e o dinheiro saiu antes, num dia que o app não
 * sabe. Por isso não há dia do mês em que o saldo tenha caído por causa dela.
 */
const saiuAntesDaData = (l: Lancamento) => !!l.foraDoSaldo && !!l.mesConta && l.mesConta < mesDe(l.data);

/** O valor digitado já inclui o que foi registrado antes dele com data até aquele dia; o que tem data posterior, não. */
export function efeitoNoSaldo(ajuste: AjusteSaldo): (l: Lancamento) => EfeitoNoSaldo {
  const definidoEm = Date.parse(ajuste.definidoEm);
  const diaInformado = hojeLocal(new Date(definidoEm));
  return (l) => {
    if (saiuAntesDaData(l)) return 'nunca';
    if (l.data <= diaInformado && (l.foraDoSaldo || Date.parse(l.criadoEm) <= definidoEm)) return 'informado';
    return l.foraDoSaldo ? 'nunca' : 'na-data';
  };
}

const somar = (ls: Lancamento[]) => ls.reduce((s, l) => s + l.valor, 0);

/** Saldo informado, mais as entradas e menos os gastos cuja data já chegou. */
export function saldoAtual(ajuste: AjusteSaldo, lancamentos: Lancamento[], hoje: DataISO): number {
  const efeito = efeitoNoSaldo(ajuste);
  const contam = lancamentos.filter((l) => l.data <= hoje && efeito(l) === 'na-data');
  return ajuste.valor + somar(contam.filter((l) => l.tipo === 'entrada')) - somar(contam.filter((l) => l.tipo === 'gasto'));
}

/** O gasto fica reservado até a data: ela ainda não chegou, mas é deste mês. */
export const ficaReservado = (l: Pick<Lancamento, 'tipo' | 'data'>, hoje: DataISO) =>
  l.tipo === 'gasto' && l.data > hoje && mesDe(l.data) === mesDe(hoje);

/** Gastos agendados para este mês: saem do disponível, mas ainda não do saldo. */
export function totalReservado(ajuste: AjusteSaldo, lancamentos: Lancamento[], hoje: DataISO): number {
  const efeito = efeitoNoSaldo(ajuste);
  return somar(lancamentos.filter((l) => ficaReservado(l, hoje) && efeito(l) === 'na-data'));
}

/**
 * A data foi escolhida num dia anterior a ela: quando ela chega, é um gasto planejado, e não um gasto de hoje. Vale a
 * última escolha: um gasto de ontem corrigido hoje para a data de hoje é gasto de hoje.
 */
export const foiAgendado = (l: Lancamento) => hojeLocal(new Date(l.dataMudouEm ?? l.criadoEm)) < l.data;
