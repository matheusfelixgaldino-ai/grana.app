import type { PointerEvent } from 'react';
import { movimentoReduzido } from './inicio';

/** Só com mouse: o centro da luz do cartão principal segue o ponteiro e volta para o canto ao sair (globals.css suaviza). */
export const luzDoCartao = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse' || movimentoReduzido()) return;
    const c = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--lx', `${((e.clientX - c.left) / c.width) * 100}%`);
    e.currentTarget.style.setProperty('--ly', `${((e.clientY - c.top) / c.height) * 100}%`);
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) {
    e.currentTarget.style.removeProperty('--lx');
    e.currentTarget.style.removeProperty('--ly');
  },
};
