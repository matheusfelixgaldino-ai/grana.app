import type { StateStorage } from 'zustand/middleware';

/** Onde os dados da pessoa ficam no navegador. */
export const CHAVE_DADOS = 'grana:v1';

/**
 * - `falhou`: há mudanças só na memória desta aba, porque a última gravação não deu certo;
 * - `conflito`: além disso, outra aba gravou. Nada é trocado sozinho: a pessoa escolhe com o que ficar.
 */
export type EstadoGravacao = 'ok' | 'falhou' | 'conflito';

let estado: EstadoGravacao = 'ok';
const ouvintes = new Set<() => void>();

export const estadoGravacao = () => estado;
export function ouvirGravacao(avisar: () => void) {
  ouvintes.add(avisar);
  return () => void ouvintes.delete(avisar);
}
export function mudarGravacao(novo: EstadoGravacao) {
  if (novo === estado) return;
  estado = novo;
  ouvintes.forEach((avisar) => avisar());
}

/** O último texto que esta aba leu ou gravou: se o que está no navegador é outro, foi outra aba que gravou. */
let conhecido: string | null = null;
export const conhecer = (texto: string) => void (conhecido = texto);

/** O que está gravado agora, seja de que aba for. null se não há nada ou se o navegador não deixa ler. */
export function textoGravado(): string | null {
  try {
    return window.localStorage.getItem(CHAVE_DADOS);
  } catch {
    return null;
  }
}

const CANAL = 'grana:dados';
/** Avisa as outras abas que os dados foram trocados de uma vez (cópia restaurada), e não somados. */
export function avisarTroca() {
  if (typeof BroadcastChannel === 'undefined') return;
  const canal = new BroadcastChannel(CANAL);
  canal.postMessage('troca');
  canal.close();
}
export function ouvirTroca(avisar: () => void) {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const canal = new BroadcastChannel(CANAL);
  canal.onmessage = avisar;
  return () => canal.close();
}

/** O que outra aba gravou e esta ainda não leu. Vazio (dados do site apagados) não conta: não há o que ler. */
export function textoDeOutraAba(): string | null {
  const texto = textoGravado();
  return texto === conhecido ? null : texto;
}

/** Muda o store sem gravar: o que veio de outra aba já está gravado, e regravar criaria um ciclo entre elas. */
let semGravar = false;
export function aplicarSemGravar(mudar: () => void) {
  semGravar = true;
  try {
    mudar();
  } finally {
    semGravar = false;
  }
}

/**
 * O localStorage, com a falha ao gravar (espaço cheio, acesso bloqueado durante o uso) virando estado, não exceção:
 * a mudança já está na memória e na tela, e o AvisoGravacao diz que ela ainda não foi salva.
 * Lança só se o navegador bloqueia o armazenamento desde o começo: aí o app nem abre (PortaoDados).
 */
export function armazenamento(): StateStorage {
  void window.localStorage;
  return {
    getItem: (chave) => (conhecido = window.localStorage.getItem(chave)),
    setItem: (chave, texto) => {
      if (semGravar) return;
      if (estado !== 'ok' && textoDeOutraAba() !== null) return mudarGravacao('conflito');
      try {
        window.localStorage.setItem(chave, texto);
        conhecido = texto;
        mudarGravacao('ok');
      } catch {
        mudarGravacao('falhou');
      }
    },
    removeItem: (chave) => {
      window.localStorage.removeItem(chave);
      conhecido = null;
    },
  };
}
