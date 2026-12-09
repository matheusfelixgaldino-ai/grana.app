/** Datas de calendário no fuso local do aparelho, como 'AAAA-MM-DD'. */
export type DataISO = string;

const pad = (n: number) => String(n).padStart(2, '0');

function paraData(data: DataISO): Date {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(a, m - 1, d);
}

function paraISO(d: Date): DataISO {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Hoje no fuso local. Nunca derive de toISOString() (UTC vira o dia às 21h em Brasília). */
export function hojeLocal(agora: Date = new Date()): DataISO {
  return paraISO(agora);
}

export function ultimoDiaDoMes(hoje: DataISO): DataISO {
  const d = paraData(hoje);
  return paraISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

/** Dias até o fim do mês, contando hoje. */
export function diasRestantesNoMes(hoje: DataISO): number {
  const d = paraData(hoje);
  return paraData(ultimoDiaDoMes(hoje)).getDate() - d.getDate() + 1;
}

export function somarDias(data: DataISO, n: number): DataISO {
  const d = paraData(data);
  return paraISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

/** 'AAAA-MM' */
export function mesDe(data: DataISO): string {
  return data.slice(0, 7);
}

/** 'DD/MM' */
export function formatarDataCurta(data: DataISO): string {
  const [, m, d] = data.split('-');
  return `${d}/${m}`;
}
