import { formatarDataCurta, somarDias, type DataISO } from '@/lib/datas';
import type { Lancamento } from '@/lib/folego/tipos';

/** "03/11" e, fora do ano de hoje, "30/11/2025". */
export function dataComAno(data: DataISO, hoje: DataISO): string {
  const [ano] = data.split('-');
  return ano === hoje.slice(0, 4) ? formatarDataCurta(data) : `${formatarDataCurta(data)}/${ano}`;
}

/** "Hoje, 27/12", "Ontem, 26/12" e, para os demais dias, só a data. `comAno`: fora do ano de hoje, "30/11/2025". */
export function tituloDoDia(data: DataISO, hoje: DataISO, comAno = false): string {
  const curta = formatarDataCurta(data);
  if (data === hoje) return `Hoje, ${curta}`;
  if (data === somarDias(hoje, -1)) return `Ontem, ${curta}`;
  return comAno ? dataComAno(data, hoje) : curta;
}

/** Junta por dia, na ordem em que os dias aparecem. */
export const agruparPorDia = (ls: Lancamento[]) => {
  const dias = new Map<DataISO, Lancamento[]>();
  for (const l of ls) dias.set(l.data, [...(dias.get(l.data) ?? []), l]);
  return [...dias].map(([data, itens]) => ({ data, itens }));
};

/** Os `n` primeiros de uma lista já em ordem, mais o que faltar do último dia: um dia nunca aparece pela metade. */
export function primeirosDias(ls: Lancamento[], n: number): Lancamento[] {
  let fim = Math.min(n, ls.length);
  while (fim > 0 && fim < ls.length && ls[fim].data === ls[fim - 1].data) fim++;
  return ls.slice(0, fim);
}
