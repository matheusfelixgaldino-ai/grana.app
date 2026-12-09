'use client';

import { useSyncExternalStore } from 'react';
import { useGrana } from './store';

/**
 * true depois que o store foi lido do localStorage. No servidor (e no prerender) é sempre false,
 * então nada que dependa de dados ou de "hoje" roda fora do navegador.
 */
export function useHidratado(): boolean {
  return useSyncExternalStore(
    (avisar) => useGrana.persist.onFinishHydration(avisar),
    () => useGrana.persist.hasHydrated(),
    () => false,
  );
}
