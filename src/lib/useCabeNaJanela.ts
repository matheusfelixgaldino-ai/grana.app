'use client';

import { useEffect, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';

/**
 * true quando o elemento, a `topo` px da borda de cima, cabe inteiro na altura da janela. Só o CSS não sabe a altura do
 * conteúdo (categorias, erro, fonte do usuário), e um formulário fixo que não cabe esconderia o "Salvar".
 *
 * Se o próprio elemento crescer e deixar de caber com a página rolada, a página rola junto: ele continua onde estava na
 * tela, em vez de voltar para o começo da página no meio do que a pessoa está fazendo.
 */
export function useCabeNaJanela(ref: RefObject<HTMLElement | null>, topo: number): boolean {
  const [cabe, setCabe] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const medir = () => setCabe(el.offsetHeight > 0 && el.offsetHeight + topo <= window.innerHeight);
    const observador = new ResizeObserver(() => {
      const antes = el.getBoundingClientRect().top;
      flushSync(medir);
      const andou = el.getBoundingClientRect().top - antes;
      if (el.offsetHeight > 0 && andou < 0) window.scrollBy({ top: andou, behavior: 'instant' });
    });
    observador.observe(el);
    window.addEventListener('resize', medir);
    return () => {
      observador.disconnect();
      window.removeEventListener('resize', medir);
    };
  }, [ref, topo]);
  return cabe;
}
