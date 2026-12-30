import { baixar } from '@/lib/baixar';
import { montarCopia, nomeDaCopia } from './copia';
import { sincronizar, useGrana } from './store';

/** Baixa tudo o que está na tela, inclusive o que ainda não foi salvo. Devolve o nome do arquivo. */
export function baixarCopia(): string {
  sincronizar();
  const nome = nomeDaCopia();
  baixar(nome, montarCopia(useGrana.getState(), new Date()), 'application/json');
  return nome;
}
