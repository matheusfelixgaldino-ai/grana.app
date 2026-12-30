'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ouvirTroca } from '@/lib/dados/gravacao';
import { useGrana } from '@/lib/dados/store';

/** Tempo do aviso na tela. Pausa enquanto o ponteiro ou o foco estão nele, e recomeça a cada Tab (WCAG 2.2.1). */
export const DURACAO_DESFAZER_MS = 6000;

interface Oferta {
  id: number;
  mensagem: string;
  desfazer(): void;
  /** Quantas ações este aviso junta (ações seguidas viram um aviso só, com um Desfazer para todas). */
  quantidade: number;
  /** Todas as ações juntadas são remoções: só aí o aviso diz "N itens removidos". */
  soRemocoes: boolean;
  /** A remoção veio do teclado: o botão removido sumiu, então o foco vai para o Desfazer. */
  focar: boolean;
}

/** Ao fechar o aviso com o foco dentro dele, devolve o foco ao título da tela (não ao <body>). */
function devolverFoco(aviso: HTMLElement | null) {
  if (!aviso?.contains(document.activeElement)) return;
  const titulo = document.querySelector<HTMLElement>('main h1');
  if (!titulo) return;
  titulo.tabIndex = -1;
  titulo.focus();
}

/** `'remocao'` quando a ação tira algo da lista; o padrão é uma ação de outro tipo (pular, guardar, tirar orçamento). */
export type TipoAcao = 'remocao' | 'outra';
/** `manterFoco`: a tela já escolheu onde o foco fica, também pelo teclado; o aviso não o puxa. */
type Oferecer = (mensagem: string, desfazer: () => void, tipo?: TipoAcao, manterFoco?: boolean) => void;
const Contexto = createContext<Oferecer | null>(null);
const ContextoFechar = createContext<() => void>(() => {});
/** Fecha o aviso aberto sem desfazer: para quem troca todos os dados de uma vez. */
export const useFecharDesfazer = () => useContext(ContextoFechar);

/** Texto do aviso que junta ações: "removidos" só se todas forem remoções; senão, neutro, dizendo que o Desfazer vale para todas. */
export function mensagemAgrupada(quantidade: number, soRemocoes: boolean): string {
  if (soRemocoes) return `${quantidade} itens removidos`;
  return quantidade === 2 ? '2 alterações. Desfazer volta as duas.' : `${quantidade} alterações. Desfazer volta todas.`;
}

/** Faz na hora e oferece "Desfazer" por alguns segundos, no lugar de um diálogo de confirmação. */
export function useDesfazer() {
  const oferecer = useContext(Contexto);
  if (!oferecer) throw new Error('useDesfazer precisa de <DesfazerProvider>');
  return oferecer;
}

export function DesfazerProvider({ children }: { children: ReactNode }) {
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [pausado, setPausado] = useState(false);
  /** Cada Tab renova o prazo: o aviso é o último da tela, e quem anda pelo teclado passa por tudo antes de chegar nele. */
  const [passos, setPassos] = useState(0);
  const seq = useRef(0);
  const viaTeclado = useRef(false);
  const aviso = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  // Última forma de interação: teclado ou ponteiro.
  useEffect(() => {
    const teclado = (e: KeyboardEvent) => {
      viaTeclado.current = true;
      if (e.key === 'Tab') setPassos((n) => n + 1);
    };
    const ponteiro = () => (viaTeclado.current = false);
    document.addEventListener('keydown', teclado, true);
    document.addEventListener('pointerdown', ponteiro, true);
    return () => {
      document.removeEventListener('keydown', teclado, true);
      document.removeEventListener('pointerdown', ponteiro, true);
    };
  }, []);

  const oferecer = useCallback<Oferecer>((mensagem, desfazer, tipo = 'outra', manterFoco = false) => {
    seq.current += 1;
    setPausado(false);
    const focar = viaTeclado.current && !manterFoco;
    // Ação com o aviso ainda na tela: agrupa num aviso só, e o Desfazer devolve todas (ninguém perde a chance de desfazer).
    // Um aviso só evita empilhar caixas sobre o conteúdo em 390px e mantém uma única região de status.
    setOferta((anterior) => {
      const remocao = tipo === 'remocao';
      if (!anterior) return { id: seq.current, mensagem, desfazer, quantidade: 1, soRemocoes: remocao, focar };
      const quantidade = anterior.quantidade + 1;
      const soRemocoes = anterior.soRemocoes && remocao;
      return {
        id: seq.current,
        mensagem: mensagemAgrupada(quantidade, soRemocoes),
        desfazer: () => {
          // Da mais nova para a mais antiga: cada uma volta à lista como estava quando saiu.
          desfazer();
          anterior.desfazer();
        },
        quantidade,
        soRemocoes,
        focar,
      };
    });
  }, []);

  const fechar = useCallback(() => {
    devolverFoco(aviso.current);
    setOferta(null);
  }, []);

  useEffect(() => {
    if (oferta?.focar) botao.current?.focus();
  }, [oferta]);

  // Saiu do exemplo: o que o aviso desfaria era do exemplo (ou de antes da escolha). Desfazer agora traria
  // dados do exemplo para os dados reais, então o aviso fecha (issue #3).
  useEffect(
    () => useGrana.subscribe((agora, antes) => {
      if (antes.demo && !agora.demo) fechar();
    }),
    [fechar],
  );

  // Outra aba restaurou uma cópia: o item que o aviso devolveria é dos dados de antes.
  useEffect(() => ouvirTroca(fechar), [fechar]);

  useEffect(() => {
    if (!oferta || pausado) return;
    const t = setTimeout(fechar, DURACAO_DESFAZER_MS);
    return () => clearTimeout(t);
  }, [oferta, pausado, passos, fechar]);

  return (
    <Contexto.Provider value={oferecer}>
      <ContextoFechar.Provider value={fechar}>{children}</ContextoFechar.Provider>
      <div
        ref={aviso}
        role="status"
        aria-label="Aviso"
        // A partir de 1024px, na borda direita do conteúdo: no centro, cobriria o formulário de Lançamentos.
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4 lg:bottom-8 lg:mx-auto lg:max-w-[1200px] lg:justify-end lg:px-8"
      >
        {oferta && (
          <div
            key={oferta.id}
            onMouseEnter={() => setPausado(true)}
            onMouseLeave={() => setPausado(false)}
            onFocus={() => setPausado(true)}
            onBlur={() => setPausado(false)}
            className="pointer-events-auto flex w-full max-w-[448px] items-center justify-between gap-3 rounded-[14px] bg-texto py-2 pl-4 pr-2 text-fundo shadow-[0_-8px_32px_rgba(29,17,48,0.12)]"
          >
            <span className="min-w-0 py-1 leading-snug [overflow-wrap:anywhere]">{oferta.mensagem}</span>
            <button
              ref={botao}
              type="button"
              onClick={() => {
                oferta.desfazer();
                fechar();
              }}
              className="min-h-12 shrink-0 rounded-full px-4 font-semibold underline-offset-4 hover:underline focus-visible:outline-fundo"
            >
              Desfazer
            </button>
          </div>
        )}
      </div>
    </Contexto.Provider>
  );
}
