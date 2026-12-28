'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * true quando o elemento, a `topo` px da borda de cima, cabe inteiro na altura da janela. Só o CSS não sabe a altura do
 * conteúdo (categorias, erro, fonte do usuário), e um formulário fixo que não cabe esconderia o "Salvar".
 */
export function useCabeNaJanela(ref: RefObject<HTMLElement | null>, topo: number): boolean {
  const [cabe, setCabe] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const medir = () => setCabe(el.offsetHeight > 0 && el.offsetHeight + topo <= window.innerHeight);
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    window.addEventListener('resize', medir);
    return () => {
      observador.disconnect();
      window.removeEventListener('resize', medir);
    };
  }, [ref, topo]);
  return cabe;
}
