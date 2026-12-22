import { mesDe, type DataISO } from '@/lib/datas';
import type { Lancamento, Meta } from '@/lib/folego/tipos';

/** Descrição do gasto que registra o guardado: "Guardar para Viagem". */
export const descricaoGuardar = (nome: string) => `Guardar para ${nome}`;

export function guardadaNoMes(meta: Meta, lancamentos: Lancamento[], hoje: DataISO): boolean {
  const mes = mesDe(hoje);
  return lancamentos.some((l) => l.tipo === 'gasto' && l.metaId === meta.id && mesDe(l.data) === mes);
}

export function puladaNoMes(meta: Meta, hoje: DataISO): boolean {
  return meta.pulados?.includes(mesDe(hoje)) ?? false;
}

/** Metas ainda não guardadas nem puladas no mês de `hoje`: saem do disponível, como contas fixas pendentes. */
export function metasPendentes(metas: Meta[], lancamentos: Lancamento[], hoje: DataISO): Meta[] {
  return metas.filter((m) => !guardadaNoMes(m, lancamentos, hoje) && !puladaNoMes(m, hoje));
}

/** Tudo o que já foi guardado para a meta, em todos os meses. */
export function totalGuardado(metaId: string, lancamentos: Lancamento[]): number {
  return lancamentos.filter((l) => l.tipo === 'gasto' && l.metaId === metaId).reduce((s, l) => s + l.valor, 0);
}
