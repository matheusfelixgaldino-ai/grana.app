'use client';

import { useEffect, useState } from 'react';

/**
 * O item com o formulário aberto no lugar da linha: um id, 'nova' ou null. Se o item sai dos dados com o formulário
 * aberto (removido em outra aba), o formulário fecha e `sumiu` fica true até a próxima vez que algo abrir ou fechar.
 * `focar`: para onde vai o foco, se ele estava no formulário que fechou.
 */
export function useItemAberto(existe: (id: string) => boolean, focar: () => void) {
  const [aberto, setAberto] = useState<string | null>(null);
  const [sumiu, setSumiu] = useState(false);
  if (aberto !== null && aberto !== 'nova' && !existe(aberto)) {
    setAberto(null);
    setSumiu(true);
  }
  useEffect(() => {
    if (sumiu && (!document.activeElement || document.activeElement === document.body)) focar();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando o item some
  }, [sumiu]);
  function abrir(id: string | null) {
    setSumiu(false);
    setAberto(id);
  }
  return { aberto, setAberto: abrir, sumiu };
}
