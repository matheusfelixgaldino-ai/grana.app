'use client';

import { useEffect, useState } from 'react';
import { hojeLocal, type DataISO } from '@/lib/datas';

/**
 * A data local de hoje, que acompanha a virada do dia com o app aberto (PWA em segundo plano):
 * recalcula ao voltar para o app (focus/visibilitychange) ou para a tela, e logo depois da meia-noite.
 * Use só depois da hidratação (lê o relógio do aparelho).
 */
export function useHoje(): DataISO {
  const [hoje, setHoje] = useState(hojeLocal);

  useEffect(() => {
    const atualizar = () => setHoje(hojeLocal());
    let timer: ReturnType<typeof setTimeout>;
    const agendar = () => {
      const agora = new Date();
      const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1, 0, 0, 1);
      timer = setTimeout(() => {
        atualizar();
        agendar();
      }, amanha.getTime() - agora.getTime());
    };
    agendar();
    // A tela pode voltar em outro dia: o Next a mantém montada e só refaz este efeito.
    atualizar();
    document.addEventListener('visibilitychange', atualizar);
    window.addEventListener('focus', atualizar);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', atualizar);
      window.removeEventListener('focus', atualizar);
    };
  }, []);

  return hoje;
}
