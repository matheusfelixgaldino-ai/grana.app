'use client';

import { useEffect, type RefObject } from 'react';

const MARCA = '#registrar';
/** Lançamentos com o foco no Valor. A marca não é id de nada: com um id, o Next rolaria a página até ele. */
export const REGISTRAR = `/lancamentos${MARCA}`;

/**
 * Quem chega por "Registrar gasto" já digita o valor; pelo menu, não. O Next mantém a tela montada entre as rotas e
 * refaz os efeitos quando ela volta, então vale em toda visita. A marca sai da URL depois de usada: voltar ou
 * recarregar não puxa o foco de novo.
 */
export function useFocoAoRegistrar(campo: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    if (window.location.hash !== MARCA) return;
    campo.current?.focus();
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, [campo]);
}
