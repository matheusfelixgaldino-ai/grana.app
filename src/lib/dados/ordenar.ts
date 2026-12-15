import type { Lancamento } from '@/lib/folego/tipos';

/** Do mais recente ao mais antigo: pela data e, no mesmo dia, pela ordem em que foram registrados. */
export const maisRecentes = (ls: Lancamento[]) =>
  [...ls].sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm));
