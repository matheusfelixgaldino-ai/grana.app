import { baixar } from '@/lib/baixar';
import { dataPorExtenso } from '@/lib/datas';
import { formatarBRL } from '@/lib/dinheiro';
import { encurtar } from '@/lib/texto';
import { lerCopia, montarCopia, nomeDaCopia } from './copia';
import type { DadosPersistidos } from './formato';
import { sincronizar, useGrana } from './store';

export interface CopiaBaixada {
  nome: string;
  /** Por que "Restaurar cópia" recusaria este arquivo, em frases prontas; null se ele pode ser restaurado. */
  problema: string | null;
  /** Os dados que foram para o arquivo: a frase do problema vale enquanto eles não mudarem. */
  base: DadosPersistidos;
}

/**
 * Baixa tudo o que está na tela, inclusive o que ainda não foi salvo. O conteúdo passa antes pela validação de
 * restaurar. Recusado, o arquivo sai mesmo assim, para a pessoa não ficar sem nada, com o problema dito.
 */
export function baixarCopia(): CopiaBaixada {
  sincronizar();
  const base = useGrana.getState();
  const nome = nomeDaCopia();
  const conteudo = montarCopia(base, new Date());
  const lida = lerCopia(conteudo);
  baixar(nome, conteudo, 'application/json');
  if (lida.ok) return { nome, problema: null, base };
  const { motivo, dataErradaEm: l } = lida;
  const data = l && dataPorExtenso(l.data);
  const detalhe = l
    ? `A data de "${encurtar(l.descricao)}", de ${formatarBRL(l.valor)}, está errada${data ? `: ${data}` : ''}. Corrija em Lançamentos e baixe de novo.`
    : motivo;
  return { nome, problema: `A cópia foi baixada, mas não poderá ser restaurada. ${detalhe}`, base };
}
