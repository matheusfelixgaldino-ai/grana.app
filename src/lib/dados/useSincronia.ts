'use client';

import { useEffect } from 'react';
import { CHAVE_DADOS, textoDeOutraAba } from './gravacao';
import { leituraFalhou, sincronizar, useGrana } from './store';

/**
 * Duas abas abertas: lê o que a outra gravou, na hora (evento `storage`) e ao voltar para esta, quando o evento pode
 * não ter chegado (aba suspensa, volta pelo histórico). As ações do store também conferem antes de mudar qualquer coisa.
 */
export function useSincronia() {
  useEffect(() => {
    const ler = () => {
      // Com os dados ilegíveis aqui, a outra aba pode tê-los consertado: lê do zero.
      if (leituraFalhou()) void useGrana.persist.rehydrate();
      else sincronizar();
    };
    const aoGravar = (e: StorageEvent) => {
      if (e.key === CHAVE_DADOS || e.key === null) ler();
    };
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible') return;
      if (!leituraFalhou() || textoDeOutraAba() !== null) ler();
    };
    window.addEventListener('storage', aoGravar);
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('focus', aoVoltar);
    window.addEventListener('pageshow', aoVoltar);
    return () => {
      window.removeEventListener('storage', aoGravar);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('focus', aoVoltar);
      window.removeEventListener('pageshow', aoVoltar);
    };
  }, []);
}
