'use client';

import { useLayoutEffect, useSyncExternalStore, type RefObject } from 'react';

/** Altura, em px, do aviso de falha ao salvar preso no topo da tela (0 sem ele): o que mais prende ou rola conta com ela. */
let altura = 0;
const ouvintes = new Set<() => void>();
function mudar(nova: number) {
  if (nova === altura) return;
  altura = nova;
  document.documentElement.style.setProperty('--aviso-topo', `${nova}px`);
  ouvintes.forEach((avisar) => avisar());
}
const assinar = (avisar: () => void) => {
  ouvintes.add(avisar);
  return () => void ouvintes.delete(avisar);
};

/** Acima desta parte da janela (fonte muito grande, celular deitado), o aviso rola com a página: preso, tomaria a tela. */
const PARTE_DA_JANELA = 0.4;

export const useAlturaDoAviso = () => useSyncExternalStore(assinar, () => altura, () => 0);

/** Mede o aviso e diz se ele pode ficar preso no topo. */
export function useAvisoPreso(ref: RefObject<HTMLElement | null>, aberto: boolean): boolean {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !aberto) return;
    const medir = () => mudar(el.offsetHeight <= window.innerHeight * PARTE_DA_JANELA ? el.offsetHeight : 0);
    medir();
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
    observador?.observe(el);
    window.addEventListener('resize', medir);
    return () => {
      observador?.disconnect();
      window.removeEventListener('resize', medir);
      mudar(0);
    };
  }, [ref, aberto]);
  return useAlturaDoAviso() > 0;
}
