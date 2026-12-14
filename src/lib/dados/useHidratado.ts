'use client';

import { useSyncExternalStore } from 'react';
import { leituraFalhou, ouvirFalhaLeitura, useGrana } from './store';

/**
 * Situação dos dados no navegador:
 * - `carregando`: ainda lendo (e sempre no servidor/prerender, onde nada depende de dados ou de "hoje");
 * - `pronto`: dados lidos;
 * - `bloqueado`: o navegador não deixa usar o armazenamento (aba anônima restrita, dados de sites bloqueados);
 * - `ilegivel`: há dados salvos, mas corrompidos.
 */
export type EstadoArmazenamento = 'carregando' | 'pronto' | 'bloqueado' | 'ilegivel';

function assinar(avisar: () => void) {
  const persist = useGrana.persist;
  if (!persist) return () => {};
  const pararHidratacao = persist.onFinishHydration(avisar);
  const pararInicio = persist.onHydrate(avisar);
  const pararFalha = ouvirFalhaLeitura(avisar);
  return () => {
    pararHidratacao();
    pararInicio();
    pararFalha();
  };
}

function ler(): EstadoArmazenamento {
  const persist = useGrana.persist;
  if (!persist) return 'bloqueado';
  if (leituraFalhou()) return 'ilegivel';
  return persist.hasHydrated() ? 'pronto' : 'carregando';
}

export function useArmazenamento(): EstadoArmazenamento {
  return useSyncExternalStore(assinar, ler, () => 'carregando');
}

/** true depois que o store foi lido do localStorage. No servidor (e no prerender) é sempre false. */
export function useHidratado(): boolean {
  return useArmazenamento() === 'pronto';
}
