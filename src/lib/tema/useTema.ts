'use client';

import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { movimentoReduzido } from '@/lib/movimento/inicio';
import { CHAVE_TEMA, COR_DA_BARRA, ehTema, marcarTema, type Tema } from './config';

/** O `data-tema` do <html> é a verdade: o script do <head> já o deixou certo, e ele vale mesmo sem armazenamento. */
const marcado = (): Tema | null => {
  const t = document.documentElement.getAttribute('data-tema');
  return ehTema(t) ? t : null;
};
const doAparelho = (): Tema => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro');

const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());

function marcar(tema: Tema | null) {
  marcarTema(tema, COR_DA_BARRA[tema ?? 'claro']);
  avisar();
}

/** A escolha não pôde ser guardada: vale só nesta página, e o que está guardado não manda mais. */
let soNaPagina = false;

/** /sobre e a 404 não têm botão de tema: ao chegar numa tela que tem, confere o que outra aba escolheu enquanto isso. */
function conferirGuardado() {
  if (soNaPagina) return;
  try {
    const t = localStorage.getItem(CHAVE_TEMA);
    const guardado = ehTema(t) ? t : null;
    if (guardado !== marcado()) marcar(guardado);
  } catch {
    // Armazenamento bloqueado: fica o que está na página.
  }
}

function assinar(ouvinte: () => void) {
  const aparelho = window.matchMedia?.('(prefers-color-scheme: dark)');
  // Outra aba trocou o tema: esta acompanha.
  const outraAba = (e: StorageEvent) => {
    if (e.key === CHAVE_TEMA || e.key === null) marcar(ehTema(e.newValue) ? e.newValue : null);
  };
  if (!ouvintes.size) conferirGuardado();
  ouvintes.add(ouvinte);
  aparelho?.addEventListener('change', ouvinte);
  window.addEventListener('storage', outraAba);
  return () => {
    ouvintes.delete(ouvinte);
    aparelho?.removeEventListener('change', ouvinte);
    window.removeEventListener('storage', outraAba);
  };
}

/** A escolha da pessoa, ou null quando o app segue o aparelho. */
export const useEscolhaTema = () => useSyncExternalStore(assinar, marcado, () => null);
/** O tema em uso, escolhido ou do aparelho. */
export const useTemaEmUso = () => useSyncExternalStore(assinar, () => marcado() ?? doAparelho(), (): Tema => 'claro');

function salvar(tema: Tema | null) {
  try {
    if (tema) localStorage.setItem(CHAVE_TEMA, tema);
    else localStorage.removeItem(CHAVE_TEMA);
    soNaPagina = false;
  } catch {
    // Armazenamento bloqueado: a escolha vale até fechar a página.
    soNaPagina = true;
  }
}

/**
 * Durante o círculo, o navegador entrega todo toque ao <html>, por cima da página. O toque encerra a transição (o
 * tema já é o novo), e o clique segue para o que está embaixo dele: nenhum botão fica travado.
 */
function liberarToques(transicao: ViewTransition) {
  const raiz = document.documentElement;
  const repassar = (e: MouseEvent) => {
    if (e.target !== raiz) return;
    const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('a, button, label, input, [tabindex]');
    alvo?.focus();
    alvo?.click();
  };
  const tocar = (e: Event) => {
    if (e.target !== raiz) return;
    transicao.skipTransition();
    document.addEventListener('click', repassar, { capture: true, once: true });
  };
  document.addEventListener('pointerdown', tocar, true);
  const soltar = () => document.removeEventListener('pointerdown', tocar, true);
  transicao.finished.then(soltar, soltar);
}

/** Última escolha pedida durante uma transição. O navegador chama a troca um instante depois do toque. */
let pedido: { tema: Tema | null } | null = null;

/**
 * Troca o tema (null = seguir o aparelho). O novo se abre num círculo a partir do centro de `origem`
 * (DESIGN.md › Movimento); sem suporte ou com movimento reduzido, troca na hora.
 */
export function escolherTema(tema: Tema | null, origem: Element) {
  const antes = (pedido ? pedido.tema : marcado()) ?? doAparelho();
  salvar(tema);
  if ((tema ?? doAparelho()) === antes && !pedido) return marcar(tema);
  if (!document.startViewTransition || movimentoReduzido()) return marcar(tema);

  // Toques seguidos: cada troca aplica sempre o último pedido, em qualquer ordem em que o navegador as chame.
  const meu = { tema };
  pedido = meu;
  const { left, top, width, height } = origem.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transicao = document.startViewTransition(() => {
    const ultimo = pedido ?? meu;
    flushSync(() => marcar(ultimo.tema));
    if (pedido === meu) pedido = null;
  });
  transicao.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    // Outro toque no meio pula esta transição: o tema já foi trocado, só não há círculo.
    .catch(() => {});
  liberarToques(transicao);
  transicao.updateCallbackDone.catch(() => {});
}
