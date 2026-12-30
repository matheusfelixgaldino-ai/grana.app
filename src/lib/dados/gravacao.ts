import type { StateStorage } from 'zustand/middleware';

/** Onde os dados da pessoa ficam no navegador. */
export const CHAVE_DADOS = 'grana:v1';

/** `falhou`: há mudanças só na memória desta aba, porque a última gravação não deu certo. */
export type EstadoGravacao = 'ok' | 'falhou';

let estado: EstadoGravacao = 'ok';
const ouvintes = new Set<() => void>();

export const estadoGravacao = () => estado;
export function ouvirGravacao(avisar: () => void) {
  ouvintes.add(avisar);
  return () => void ouvintes.delete(avisar);
}
function mudar(novo: EstadoGravacao) {
  if (novo === estado) return;
  estado = novo;
  ouvintes.forEach((avisar) => avisar());
}

/**
 * O localStorage, com a falha ao gravar (espaço cheio, acesso bloqueado durante o uso) virando estado, não exceção:
 * a mudança já está na memória e na tela, e o AvisoGravacao diz que ela ainda não foi salva.
 * Lança só se o navegador bloqueia o armazenamento desde o começo: aí o app nem abre (PortaoDados).
 */
export function armazenamento(): StateStorage {
  void window.localStorage;
  return {
    getItem: (chave) => window.localStorage.getItem(chave),
    setItem: (chave, texto) => {
      try {
        window.localStorage.setItem(chave, texto);
        mudar('ok');
      } catch {
        mudar('falhou');
      }
    },
    removeItem: (chave) => window.localStorage.removeItem(chave),
  };
}
