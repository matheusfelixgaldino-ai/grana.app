'use client';

import { useSyncExternalStore } from 'react';
import { hojeLocal, type DataISO } from '@/lib/datas';

const nada = () => () => {};

/**
 * Hoje no relógio do aparelho, ou null no servidor e na hidratação. A apresentação é pré-renderizada
 * sem data (o build não sabe o dia de quem abre); o que depende de hoje aparece logo depois.
 */
export function useHojeCliente(): DataISO | null {
  return useSyncExternalStore(nada, hojeLocal, () => null);
}
