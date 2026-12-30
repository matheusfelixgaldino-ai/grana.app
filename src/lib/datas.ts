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

/** 'AAAA-MM-DD' de um dia que existe no calendário: 31/02 não passa. */
export function ehDataReal(texto: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(texto) && !Number.isNaN(Date.parse(`${texto}T00:00:00Z`)) && new Date(`${texto}T00:00:00Z`).toISOString().slice(0, 10) === texto;
}

/** Anos que um lançamento registrado ou editado no app pode ter. */
const LIMITES = { min: '2000-01-01', max: '2100-12-31' };

/** Data que existe, com ano de 2000 a 2100. */
export const dataAceita = (texto: string) => ehDataReal(texto) && texto >= LIMITES.min && texto <= LIMITES.max;

/** 'DD/MM/AAAA' com o ano inteiro, mesmo que ele tenha mais de 4 dígitos; null se não é uma data. */
export function dataPorExtenso(texto: string): string | null {
  const partes = /^(\d{4,})-(\d{2})-(\d{2})(?!\d)/.exec(texto);
  return partes && `${partes[3]}/${partes[2]}/${partes[1]}`;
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

/** Dias de calendário de `de` até `ate` (0 se forem o mesmo dia; negativo se `ate` vier antes). */
export function diasEntre(de: DataISO, ate: DataISO): number {
  const [a1, m1, d1] = de.split('-').map(Number);
  const [a2, m2, d2] = ate.split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}

/** 'AAAA-MM' */
export function mesDe(data: DataISO): string {
  return data.slice(0, 7);
}

/** 'AAAA-MM' seguinte. */
export function mesSeguinte(mes: string): string {
  return mesDe(somarDias(ultimoDiaDoMes(`${mes}-01`), 1));
}

/** O dia `dia` (1–31) do mês 'AAAA-MM'. Num mês mais curto, o último dia dele: dia 31 em fevereiro é 28 ou 29. */
export function dataNoMes(mes: string, dia: number): DataISO {
  const data = `${mes}-${pad(dia)}`;
  const ultimo = ultimoDiaDoMes(`${mes}-01`);
  return data < ultimo ? data : ultimo;
}

/** Último dia do mês anterior ao de `data`. */
export function fimDoMesAnterior(data: DataISO): DataISO {
  return somarDias(`${mesDe(data)}-01`, -1);
}

/** Nome do mês em minúsculas: "dezembro". */
export function nomeDoMes(data: DataISO): string {
  return paraData(data).toLocaleDateString('pt-BR', { month: 'long' });
}

/** 'DD/MM' */
export function formatarDataCurta(data: DataISO): string {
  const [, m, d] = data.split('-');
  return `${d}/${m}`;
}
