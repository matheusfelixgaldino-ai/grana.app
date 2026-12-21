'use client';

import { useEffect } from 'react';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { decidirExemplo, PARAM_EXEMPLO, temDadosProprios } from '@/lib/landing/exemplo';

/**
 * Atende o "Ver com dados de exemplo" da apresentação (/sobre → /?exemplo): carrega o demo
 * quando ainda não há dados da pessoa e tira o parâmetro da URL. Não desenha nada.
 * Só decide depois de ler o armazenamento, com o estado lido naquele momento.
 */
export function AbrirExemplo() {
  const hidratado = useHidratado();

  useEffect(() => {
    if (!hidratado) return;
    const estado = useGrana.getState();
    const { carregar, limpar } = decidirExemplo(window.location.search, temDadosProprios(estado));
    if (carregar) estado.carregarDemo();
    if (limpar) {
      const url = new URL(window.location.href);
      url.searchParams.delete(PARAM_EXEMPLO);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
  }, [hidratado]);

  return null;
}
