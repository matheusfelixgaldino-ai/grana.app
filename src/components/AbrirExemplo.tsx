'use client';

import { useEffect } from 'react';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { decidirExemplo, PARAM_EXEMPLO } from '@/lib/landing/exemplo';

/**
 * Atende o "Ver com dados de exemplo" da apresentação (/sobre → /?exemplo): carrega o demo
 * quando ainda não há dados e tira o parâmetro da URL. Não desenha nada.
 */
export function AbrirExemplo() {
  const hidratado = useHidratado();
  const temDados = useGrana((s) => s.ajuste !== null);
  const carregarDemo = useGrana((s) => s.carregarDemo);

  useEffect(() => {
    if (!hidratado) return;
    const { carregar, limpar } = decidirExemplo(window.location.search, temDados);
    if (carregar) carregarDemo();
    if (limpar) {
      const url = new URL(window.location.href);
      url.searchParams.delete(PARAM_EXEMPLO);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
    // Só na chegada: depois de "Começar com meus dados", o parâmetro já saiu da URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidratado]);

  return null;
}
