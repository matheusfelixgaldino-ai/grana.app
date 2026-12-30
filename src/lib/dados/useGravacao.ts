'use client';

import { useSyncExternalStore } from 'react';
import { estadoGravacao, ouvirGravacao, type EstadoGravacao } from './gravacao';

export function useGravacao(): EstadoGravacao {
  return useSyncExternalStore(ouvirGravacao, estadoGravacao, () => 'ok');
}
